<?php

namespace App\Services\Agent;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * Live model catalog for the admin AI assistant.
 *
 * Providers rotate their free tier without warning, so the selectable model
 * list MUST be discovered at runtime — a hardcoded array silently rots and the
 * assistant starts failing with "model not found" the moment a model is retired
 * (this already happened: 6 of 7 hardcoded models were retired upstream).
 *
 * Provider-agnostic: reads the OpenAI-compatible `GET {api_base}/models`
 * endpoint, which is public on both OpenRouter and OpenCode Zen (no auth), so
 * discovery works even before the API key is configured.
 *
 * A model is offered as "free" only when it is zero-priced (or carries the
 * `:free` / `-free` marker) AND can actually run this assistant — it must emit
 * text and support tool calling, because the agentic loop is tool-calling only.
 */
class ModelCatalog
{
    /** Cache key + TTL for the discovered model list. */
    public const CACHE_KEY = 'ai_model_catalog';

    public const CACHE_TTL = 3600;

    /**
     * Last-resort list, used only when the provider is unreachable so the model
     * dropdown never renders empty. OpenRouter free models verified
     * 2026-11-28 (free, text output, tool-calling).
     */
    public const FALLBACK_FREE_MODELS = [
        'baidu/ernie-5.5-flash-preview:free',
        'google/gemma-4-31b-it:free',
        'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
        'nvidia/nemotron-3-ultra-550b-a55b:free',
        'nvidia/nemotron-3.5-lightning:free',
        'nvidia/nemotron-3.5-super-vl:free',
        'particle-ai/particle-1:free',
        'recursive/flint-v1.0:free',
    ];

    /**
     * Every model id the provider currently serves (cached).
     *
     * @return list<string>
     */
    public static function all(): array
    {
        return self::catalog()['models'];
    }

    /**
     * Free, chat-capable, tool-calling models — the picker's contents.
     *
     * @return list<string>
     */
    public static function free(): array
    {
        $free = self::catalog()['free'];

        return $free === [] ? self::FALLBACK_FREE_MODELS : $free;
    }

    /**
     * Resolve the model actually used for a request.
     *
     * A configured override (env AI_MODEL / the saved setting) is honoured when
     * the provider still serves it — including paid models the admin picked
     * deliberately. If it is blank or no longer offered, fall back to the first
     * live free model so a retired default self-heals instead of hard-failing.
     */
    public static function resolve(?string $configured = null): string
    {
        $configured = trim((string) $configured);

        if ($configured !== '' && in_array($configured, self::all(), true)) {
            return $configured;
        }

        return self::free()[0] ?? self::FALLBACK_FREE_MODELS[0];
    }

    /**
     * Model ids to show in the picker: the free lineup, plus the currently
     * configured model when it is a valid non-free override (e.g. a paid model)
     * so the admin can always see and re-select what is actually in use.
     *
     * @return list<string>
     */
    public static function selectable(?string $configured = null): array
    {
        $models = self::free();
        $configured = trim((string) $configured);

        if ($configured !== '' && in_array($configured, self::all(), true) && ! in_array($configured, $models, true)) {
            array_unshift($models, $configured);
        }

        return $models;
    }

    /** Drop the cached catalog (called after a settings change). */
    public static function forget(): void
    {
        try {
            Cache::forget(self::CACHE_KEY);
        } catch (\Throwable $e) {
            // A cache outage must never break the AI endpoints.
        }
    }

    /**
     * The cached `['models' => [...], 'free' => [...]]` payload.
     *
     * A cache-store outage (e.g. Redis down) degrades to an uncached live fetch
     * rather than an error — `Cache::remember` itself throws in that case, so
     * that call has to sit inside the try, not merely the closure.
     *
     * @return array{models: list<string>, free: list<string>}
     */
    private static function catalog(): array
    {
        try {
            return Cache::remember(self::CACHE_KEY, self::CACHE_TTL, fn () => self::discover());
        } catch (\Throwable $e) {
            return self::discover();
        }
    }

    /**
     * Query the provider's public `/models` endpoint and classify each entry.
     *
     * @return array{models: list<string>, free: list<string>}
     */
    private static function discover(): array
    {
        $base = rtrim((string) (config('agent.api_base') ?: 'https://openrouter.ai/api/v1'), '/');

        try {
            $resp = Http::acceptJson()
                ->timeout(15)
                ->get($base . '/models');

            if (! $resp->successful()) {
                return self::fallbackCatalog();
            }

            $payload = $resp->json();
            $rows = $payload['data'] ?? $payload;

            if (! is_array($rows) || $rows === []) {
                return self::fallbackCatalog();
            }

            $models = [];
            $free = [];

            foreach ($rows as $row) {
                $id = is_array($row) ? ($row['id'] ?? null) : (is_string($row) ? $row : null);

                if (! is_string($id) || $id === '') {
                    continue;
                }

                $models[] = $id;

                if (self::isFree($row) && self::isChatCapable($row)) {
                    $free[] = $id;
                }
            }

            if ($models === []) {
                return self::fallbackCatalog();
            }

            $models = array_values(array_unique($models));
            $free = array_values(array_unique($free));
            sort($free);

            return ['models' => $models, 'free' => $free];
        } catch (\Throwable $e) {
            return self::fallbackCatalog();
        }
    }

    /**
     * Zero-priced, or explicitly marked free by the provider's id convention.
     *
     * @param  mixed  $row
     */
    private static function isFree($row): bool
    {
        $id = is_array($row) ? (string) ($row['id'] ?? '') : (string) $row;

        if (str_ends_with($id, ':free') || str_ends_with($id, '-free')) {
            return true;
        }

        if (! is_array($row) || ! isset($row['pricing']) || ! is_array($row['pricing'])) {
            return false;
        }

        $prompt = $row['pricing']['prompt'] ?? null;
        $completion = $row['pricing']['completion'] ?? null;

        return $prompt !== null
            && $completion !== null
            && (float) $prompt === 0.0
            && (float) $completion === 0.0;
    }

    /**
     * Can this model actually drive the agentic loop?
     *
     * Requires text output and tool-calling support. Providers that omit these
     * fields (OpenCode Zen) are assumed capable, preserving prior behaviour.
     *
     * @param  mixed  $row
     */
    private static function isChatCapable($row): bool
    {
        if (! is_array($row)) {
            return true;
        }

        $params = $row['supported_parameters'] ?? null;
        if (is_array($params) && ! in_array('tools', $params, true)) {
            return false;
        }

        $outputs = $row['architecture']['output_modalities'] ?? null;
        if (is_array($outputs) && ! in_array('text', $outputs, true)) {
            return false;
        }

        return true;
    }

    /**
     * @return array{models: list<string>, free: list<string>}
     */
    private static function fallbackCatalog(): array
    {
        return ['models' => self::FALLBACK_FREE_MODELS, 'free' => self::FALLBACK_FREE_MODELS];
    }
}
