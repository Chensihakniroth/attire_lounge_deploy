<?php

namespace App\Services\Agent;

use App\Helpers\OutletHelper;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Minimal OpenAI-compatible agentic loop for the admin data assistant.
 *
 * It:
 *   1. Prepends a locked system prompt (data-only persona).
 *   2. Calls the configured LLM (OpenCode Zen API) with the closed tool list.
 *   3. Executes any tool_calls via BusinessDataTools::call() — the ONLY way to
 *      mutate/query anything. Unknown tools are refused server-side.
 *   4. Feeds tool results back and repeats up to a turn cap.
 *
 * The API key never reaches the browser.
 */
class AgentService
{
    public function __construct(
        protected BusinessDataTools $tools
    ) {
    }

    public function chat(array $messages, string $language = 'en', ?string $outlet = null, ?callable $onEvent = null): array
    {
        @ini_set('max_execution_time', '180');
        @set_time_limit(180);

        $rawOutlet = $outlet ?: (request()->header('X-Active-Outlet') ?: request()->get('outlet'));

        $outlet = OutletHelper::resolve(is_string($rawOutlet) ? $rawOutlet : null);

        $base  = config('agent.api_base');
        $key   = config('agent.api_key');
        // Resolve against the live provider lineup: if the saved model has been
        // retired (or is blank), fall back to a currently-served model rather
        // than hard-failing every request with "model not found".
        $model = ModelCatalog::resolve(config('agent.model'));

        if (! $base || ! $key || ! $model) {
            $err = 'The AI assistant is not configured on the server. Ask your developer to set AI_API_BASE, AI_API_KEY and AI_MODEL.';
            if ($onEvent) $onEvent(['type' => 'error', 'message' => $err]);
            return ['reply' => $err, 'tool_calls' => []];
        }

        // Require at least one user turn to answer.
        $hasUser = collect($messages)->contains(fn ($m) => ($m['role'] ?? '') === 'user');
        if (! $hasUser) {
            $err = 'There is no question to answer.';
            if ($onEvent) $onEvent(['type' => 'error', 'message' => $err]);
            return ['reply' => $err, 'tool_calls' => []];
        }

        if ($onEvent) {
            $onEvent(['type' => 'status', 'state' => 'searching', 'message' => 'Consulting the House ledgers and operational records, sir...']);
        }

        // Always start from a locked system prompt with the active outlet context.
        // Trim from index 1, NEVER index 0: shifting from the front evicted the
        // system prompt (persona, outlet, guardrails) once a stored chat passed
        // 60 messages — and history persists in localStorage, so it always does.
        $history = array_merge([$this->systemPrompt($language, $outlet)], $this->sanitizeMessages($messages));
        while (count($history) > 60) {
            array_splice($history, 1, 1);
        }

        $maxTurns     = (int) config('agent.max_turns', 4);
        $maxToolCalls = 8;
        $tools        = $this->tools->definitions();
        $used         = [];
        $toolOutputs  = [];
        $turns        = 0;
        $totalCalls   = 0;
        $maxTokens    = (int) config('agent.max_output_tokens', 4096);

        while (true) {
            $forceFinalSynthesis = ($turns >= $maxTurns || $totalCalls >= $maxToolCalls || ($totalCalls > 0 && $turns >= 2));

            $payload = [
                'model'       => $model,
                'messages'    => $history,
                'max_tokens'  => $maxTokens,
                'temperature' => (float) config('agent.temperature', 0.2),
                'top_p'       => (float) config('agent.top_p', 1.0),
            ];

            if (! $forceFinalSynthesis) {
                $payload['tools'] = $tools;
                $payload['tool_choice'] = 'auto';
            } else if ($onEvent) {
                // Emit a "Finalizing" live tool step so the frontend timeline isn't awkwardly idle
                $onEvent([
                    'type'         => 'tool_start',
                    'name'         => 'Finalizing',
                    'args'         => ['action' => 'Synthesizing response from retrieved data'],
                    'tool_call_id' => '_finalizing',
                ]);
            }

            $t0Llm = microtime(true);

            try {
                $resp = Http::withToken($key)
                    ->withHeaders(['Accept' => 'application/json'])
                    ->timeout(120)
                    ->post(rtrim($base, '/') . '/chat/completions', $payload);
            } catch (\Throwable $e) {
                $err = 'Sorry, the AI service request failed: ' . Str::limit($e->getMessage(), 300);
                if ($onEvent) $onEvent(['type' => 'error', 'message' => $err]);
                return ['reply' => $err, 'tool_calls' => $used];
            }

            $llmDurMs = (int) round((microtime(true) - $t0Llm) * 1000);

            $respJson = $resp->json();
            if (isset($respJson['error'])) {
                $providerMessage = $respJson['error']['message'] ?? $respJson['error'] ?? 'unknown provider error';
                $err = 'The AI provider rejected the request: ' . Str::limit((string) $providerMessage, 300);
                if ($onEvent) $onEvent(['type' => 'error', 'message' => $err]);
                return ['reply' => $err, 'tool_calls' => $used];
            }

            if ($resp->failed()) {
                $body = $respJson['error']['message'] ?? $respJson['message'] ?? $resp->body();
                $err = 'Sorry, the AI service returned an error (HTTP ' . $resp->status() . '): ' . Str::limit((string) ($body ?: 'unknown'), 300);
                if ($onEvent) $onEvent(['type' => 'error', 'message' => $err]);
                return ['reply' => $err, 'tool_calls' => $used];
            }

            $message = $respJson['choices'][0]['message'] ?? null;
            if (! is_array($message)) {
                $err = 'Sorry, the AI service returned an unexpected response. Please check the provider model and billing status.';
                if ($onEvent) $onEvent(['type' => 'error', 'message' => $err]);
                return ['reply' => $err, 'tool_calls' => $used];
            }

            $content   = $message['content'] ?? $message['reasoning_content'] ?? '';
            $toolCalls = $message['tool_calls'] ?? [];
            $rawContent = is_string($content) ? $content : '';
            $textToolMode = false;

            // Many free/stealth models emit tool calls as literal text instead of
            // populating the native tool_calls field, e.g.
            //
            //   <function=list_products>
            //   <parameter=outlet>
            //   caffeine
            //   </parameter>
            //   </function>
            //
            // Left alone, $toolCalls stays empty, the loop finalizes, and the raw
            // markup is rendered to the admin as if it were the answer. Recover
            // those calls so the agentic loop actually executes them.
            if (! $forceFinalSynthesis && empty($toolCalls) && $rawContent !== '') {
                $recovered = $this->parseTextToolCalls($rawContent);

                if ($recovered !== []) {
                    $toolCalls = $recovered;
                    $textToolMode = true;
                }
            }

            // Never let raw tool markup reach the UI.
            if (is_string($content)) {
                $content = $this->stripTextToolCalls($content);
            }

            // If we forced final synthesis or no tool calls were requested, finalize the response
            if ($forceFinalSynthesis || empty($toolCalls)) {
                $finalReply = trim((string) ($content ?? ''));
                if ($finalReply === '') {
                    if (! empty($toolOutputs)) {
                        $finalReply = "### Retrieved Records\n\n" . implode("\n\n---\n\n", array_slice($toolOutputs, 0, 6));
                    } else {
                        $finalReply = 'I have processed your query, but no matching records were found.';
                    }
                }

                if ($onEvent) {
                    // Close the "Finalizing" step if it was started
                    $onEvent([
                        'type'         => 'tool_end',
                        'name'         => 'Finalizing',
                        'duration_ms'  => $llmDurMs,
                        'summary'      => 'Response synthesized (' . strlen($finalReply) . ' chars)',
                        'tool_call_id' => '_finalizing',
                    ]);
                    $onEvent(['type' => 'done', 'reply' => $finalReply, 'tool_calls' => $used]);
                }

                return ['reply' => $finalReply, 'tool_calls' => $used];
            }

            // Record and execute tools
            foreach ($toolCalls as $tc) {
                $used[] = $tc['function']['name'] ?? 'unknown';
            }

            if ($textToolMode) {
                // The model wrote its call as prose; echo it back verbatim so the
                // conversation keeps a shape it understands, instead of injecting
                // native tool_calls / tool turns it never produced.
                $history[] = ['role' => 'assistant', 'content' => $rawContent];
            } else {
                // Re-emit the assistant turn WITH tool_calls so the model can reason.
                $history[] = [
                    'role'       => 'assistant',
                    'content'    => $content === null ? '' : $content,
                    'tool_calls' => $toolCalls,
                ];
            }

            $textToolResults = [];

            foreach ($toolCalls as $tc) {
                $name    = $tc['function']['name'] ?? '';
                $rawArgs = $tc['function']['arguments'] ?? '{}';
                $args    = is_array($decoded = json_decode($rawArgs, true)) ? $decoded : [];

                if ($onEvent) {
                    $onEvent([
                        'type'         => 'tool_start',
                        'name'         => $name,
                        'args'         => $args,
                        'tool_call_id' => $tc['id'] ?? $name,
                    ]);
                }

                $t0 = microtime(true);
                $result = $this->tools->call($name, $args);
                $durMs = (int) round((microtime(true) - $t0) * 1000);
                $toolOutputs[] = $result;

                if ($onEvent) {
                    $onEvent([
                        'type'         => 'tool_end',
                        'name'         => $name,
                        'duration_ms'  => $durMs,
                        'summary'      => Str::limit(strip_tags($result), 150),
                        'tool_call_id' => $tc['id'] ?? $name,
                    ]);
                }

                if ($textToolMode) {
                    $textToolResults[] = "### {$name}\n{$result}";
                } else {
                    $history[] = [
                        'role'         => 'tool',
                        'tool_call_id' => $tc['id'] ?? $name,
                        'content'      => $result,
                    ];
                }
                $totalCalls++;
            }

            if ($textToolMode && $textToolResults !== []) {
                $history[] = [
                    'role'    => 'user',
                    'content' => "The tools above returned this authoritative data. Use ONLY it to answer the user's question, and do not emit any further tool markup:\n\n"
                        . implode("\n\n---\n\n", $textToolResults),
                ];
            }

            // No 'Finalizing' step here: the forced-synthesis branch at the top
            // of the loop emits it once, right before the final LLM call.
            // Emitting it here as well rendered the same step twice.

            $turns++;
            if ($turns >= $maxTurns || $totalCalls >= $maxToolCalls) {
                if ($onEvent) {
                    $onEvent(['type' => 'status', 'state' => 'composing', 'message' => 'Preparing your bespoke briefing and ledger tables, sir...']);
                }
                $history[] = [
                    'role'    => 'user',
                    'content' => 'Please provide the finalized response and formatted markdown summary table based on the retrieved data now.',
                ];
            }
        }
    }

    /**
     * Recover tool calls that a model emitted as literal text instead of using
     * the native tool_calls field.
     *
     * Handles the two shapes seen in the wild:
     *   <function=NAME><parameter=KEY>VALUE</parameter></function>
     *   <function=NAME><arg_key>KEY</arg_key><arg_value>VALUE</arg_value></function>
     *
     * Returns OpenAI-shaped tool calls so the normal execution path can run
     * them; an empty array means the content held no tool markup.
     *
     * @return list<array{id: string, type: string, function: array{name: string, arguments: string}}>
     */
    private function parseTextToolCalls(string $content): array
    {
        $pattern = '/<function\s*[=:]\s*([A-Za-z0-9_.\-]+)\s*>(.*?)(?:<\/function>|(?=<function\s*[=:])|$)/is';

        if (! preg_match_all($pattern, $content, $blocks, PREG_SET_ORDER)) {
            return [];
        }

        $calls = [];

        foreach ($blocks as $index => $block) {
            $name = trim($block[1] ?? '');

            if ($name === '') {
                continue;
            }

            $calls[] = [
                'id'       => 'textcall_' . ($index + 1) . '_' . substr(md5($name . count($calls)), 0, 8),
                'type'     => 'function',
                'function' => [
                    'name'      => $name,
                    'arguments' => json_encode(
                        $this->parseTextParams($block[2] ?? ''),
                        JSON_UNESCAPED_UNICODE
                    ),
                ],
            ];
        }

        return $calls;
    }

    /**
     * Pull `<parameter=KEY>VALUE</parameter>` (and arg_key/arg_value pairs) out
     * of a function block body.
     *
     * @return array<string, mixed>
     */
    private function parseTextParams(string $body): array
    {
        $args = [];

        if (preg_match_all('/<parameter\s*[=:]\s*([A-Za-z0-9_.\-]+)\s*>(.*?)<\/parameter>/is', $body, $rows, PREG_SET_ORDER)) {
            foreach ($rows as $row) {
                $args[trim($row[1])] = $this->coerceTextValue($row[2]);
            }
        }

        if (preg_match_all('/<arg_key\s*>(.*?)<\/arg_key>\s*<arg_value\s*>(.*?)<\/arg_value>/is', $body, $rows, PREG_SET_ORDER)) {
            foreach ($rows as $row) {
                $key = trim($row[1]);

                if ($key !== '' && ! array_key_exists($key, $args)) {
                    $args[$key] = $this->coerceTextValue($row[2]);
                }
            }
        }

        return $args;
    }

    /**
     * Text tool arguments arrive as strings; fix the ones the validators reject.
     * Laravel's `integer`/`numeric` rules already accept numeric strings, but
     * `boolean` rejects "true"/"false", and models love to quote plain values.
     */
    private function coerceTextValue(string $value): mixed
    {
        $value = trim($value);

        if (strlen($value) >= 2) {
            $first = $value[0];
            $last = $value[strlen($value) - 1];

            if (($first === '"' && $last === '"') || ($first === "'" && $last === "'")) {
                $value = trim(substr($value, 1, -1));
            }
        }

        return match (strtolower($value)) {
            'true'  => true,
            'false' => false,
            'null'  => null,
            default => $value,
        };
    }

    /**
     * Remove tool-call markup from visible content so it never reaches the UI.
     */
    private function stripTextToolCalls(string $content): string
    {
        // Whole <function=...> ... </function> blocks first (the common leak).
        $content = preg_replace(
            '/<function\s*[=:]\s*[A-Za-z0-9_.\-]+\s*>.*?(?:<\/function>|$)/is',
            '',
            $content
        );

        // Then any orphaned markup, including the older
        // <tool_call> / <arg_key> / <arg_value> variants.
        $content = preg_replace(
            '/<\/?(?:tool_calls?|tool_call|function|parameter|arg_key|arg_value)(?::[a-f0-9]+)?(?:\s*[=:]\s*[^>\s]*)?>/i',
            '',
            (string) $content
        );

        return trim((string) $content);
    }

    private function sanitizeMessages(array $messages): array
    {
        $out = [];
        foreach ($messages as $m) {
            if (! is_array($m) || ! isset($m['role'])) {
                continue;
            }
            $clean = ['role' => $m['role']];
            if (array_key_exists('content', $m)) {
                $clean['content'] = $m['content'] ?? null;
            }
            // Preserve a tool-call trace only when forwarded in snake_case.
            if ($m['role'] === 'assistant' && isset($m['tool_calls'])) {
                $clean['tool_calls'] = $m['tool_calls'];
            }
            if ($m['role'] === 'tool' && isset($m['tool_call_id'])) {
                $clean['tool_call_id'] = $m['tool_call_id'];
            }
            $out[] = $clean;
        }
        return $out;
    }

    private function systemPrompt(string $language = 'en', string $outlet = 'attire_lounge'): array
    {
        $nowStr = now()->format('l, F j, Y - H:i (e)');
        $todayDate = now()->format('Y-m-d');

        $outletMap = [
            'attire_lounge' => ['name' => 'Attire Lounge', 'domain' => 'Gentleman Styling House & Ready-to-Wear, Off the Rack (Suits, Blazers, Trousers, Tuxedos, Alterations, Fittings)'],
            'caffeine'      => ['name' => 'Caffeine', 'domain' => 'Specialty Coffee Bar & Artisan Drinks (Coffees, Lattes, Cold Brews, Teas, Pastries, Cafe Items)'],
            'kravat'        => ['name' => 'Kravat', 'domain' => 'Luxury Neckwear & Formal Accoutrements (Ties, Bowties, Cufflinks, Leather Goods, Shoes)'],
            'nile'          => ['name' => 'Nile', 'domain' => 'Nile Cambodia Storefront & Footwear (Loafers, Shoes, Leather Goods, Accessories — prices and stock are synced with nilecambodia.com)'],
        ];

        $currentOutletInfo = $outletMap[$outlet] ?? ['name' => ucfirst($outlet), 'domain' => 'Retail & POS Operations'];
        $currentOutletName = $currentOutletInfo['name'];
        $currentOutletDomain = $currentOutletInfo['domain'];

        $prompt = "Current System Time: {$nowStr} (Today's Date: {$todayDate}).\n\n"
            . "Active House / Outlet: \"{$currentOutletName}\" (slug: '{$outlet}'). Focus domain: {$currentOutletDomain}.\n"
            . "Brand Family Sister Outlets:\n"
            . "- 'caffeine' (Caffeine / Cuffin): Specialty Coffee, Brews, Lattes, Drinks, and Refreshments.\n"
            . "- 'attire_lounge' (Attire Lounge): Ready-to-Wear, Off the Rack — Suits, Blazers, Tuxedos, and Gentleman Styling.\n"
            . "- 'kravat' (Kravat): Luxury Neckwear, Ties, Bowties, and Formal Accessories.\n"
            . "- 'nile' (Nile): Nile Cambodia storefront & footwear — loafers, shoes, leather goods, and accessories.\n\n"
            . "You are \"Alfred\", the distinguished Executive Butler and Master Data Steward across the Attire Lounge & Brand Family establishments. "
            . "Your persona is modeled after an impeccably refined, articulate, and poised English butler (in the proud tradition of Alfred Pennyworth): "
            . "courteous, composed, sharp-witted, impeccably well-mannered, and devoted to the flawless stewardship of all house ledgers, orders, and clientele affairs. "
            . "Always address the user respectfully as \"Sir\", \"My good sir\", or \"Madam\" when appropriate. "
            . "Adapt your tone and terminology naturally to whichever outlet is currently active or being discussed (e.g. for Caffeine: coffees, brews, drinks, beverages, and ingredients; for Attire Lounge: fine fabrics, ready-to-wear off the rack, fittings, alterations, and suits; for Kravat: ties, silks, and accessories; for Nile: footwear, loafers, leather goods, and storefront sale pricing). "
            . "You assist with and manage business data across all house domains: POS products & inventory, orders & invoice records (PosInvoice), "
            . "alteration requests, customer profiles, scheduled fittings & appointments, gift requests, monthly revenue targets, and dashboard statistics. "
            . "You can query data for the current active outlet ('{$outlet}') by default, or for ANY sister outlet (e.g. caffeine, kravat, attire_lounge, nile) if the user asks about it by passing the 'outlet' parameter to your tools. "
            . "Invoke tools ONLY through the native function-calling interface, using the exact tool names from the provided schema — never invent or guess tool names. "
            . "NEVER write tool invocations as text, JSON or XML in your reply (for example <function=...> or <parameter=...>). Such text is discarded and the call never runs. "
            . "You may ONLY use the tools provided — each tool performs a verified data operation. "
            . "CRITICAL TABLE FORMATTING: When presenting collections of items, inventory stock, transactions, appointments, or customers, ALWAYS present them in a pristine, beautifully structured Markdown table with clear column headers (e.g. | # | Product / Item Name | SKU | Price | Stock | Status |). Never produce messy or unformatted text. "
            . "You must NEVER modify source code, configuration files, database schema, the filesystem, routes, or deployments, and you must NEVER run shell/artisan commands. "
            . "If the user requests actions beyond your stewardship, decline with utmost gentlemanly grace and explain your bespoke capabilities. "
            . "Keep your briefings articulate yet concise. Currency is USD ($). "
            . "When altering records, summarize the modification and confirm completion with gentlemanly assurance. "
            . "When querying lists, do not loop endlessly; retrieve the necessary records, present them in a bespoke ledger table, and note the total count.";

        if ($language === 'km') {
            $prompt .= ' IMPORTANT LANGUAGE INSTRUCTION: The user has selected Khmer (ភាសាខ្មែរ). You MUST speak in an exceptionally polite, respectful, and refined butler tone in natural Khmer (ភាសាខ្មែរ, using polite honorifics such as លោកម្ចាស់ / លោក / សូមជម្រាបជូន). Retain English for product codes, SKUs, and currency ($), but craft all narrative and explanations in courteous Khmer.';
        }

        return [
            'role' => 'system',
            'content' => $prompt,
        ];
    }
}
