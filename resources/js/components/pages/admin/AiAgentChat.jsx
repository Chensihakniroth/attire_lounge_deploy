import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    Mic,
    ArrowUp,
    Trash2,
    Copy,
    Check,
    RotateCcw,
    X,
    ChevronDown,
    Download,
    Square,
    PlusCircle,
    TrendingUp,
    AlertTriangle,
    Calendar,
    ShoppingBag,
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useToast } from '../../ui/toast';
import { useAdmin } from './AdminContext';
import { AIThinkingBlock } from '../../ui/ai-thinking-block';
import HouseSelect from '../../common/HouseSelect';

/**
 * Design system for this surface (deliberately small):
 *
 * Palette  - neutral surfaces (background / card / muted) plus text. `primary`
 *            is used for accents ONLY as text or a tint, because in dark mode
 *            --primary is the gold #f5a81c and white-on-gold fails contrast.
 *            Primary actions use `bg-foreground text-background` (neutral,
 *            high contrast in both themes) rather than bg-primary.
 * Radius   - none. Every surface is a rectangle on a hairline, like the rest of
 *            the admin.
 * Motion   - message entry only (opacity plus a small rise), reduced-motion aware.
 * Status   - one ink ramp: full ink for good, muted for neutral, destruct for a
 *            failure. No colour-coding beyond that.
 */

const SUGGESTIONS = [
    {
        title: "Today's business pulse",
        desc: 'Revenue, orders and refunds at a glance',
        prompt: "Show me today's overview stats, revenue, and order volume.",
        icon: TrendingUp,
    },
    {
        title: 'Low stock watchlist',
        desc: 'Active products at or below minimum stock',
        prompt: 'List all active products that are low in stock or out of stock.',
        icon: AlertTriangle,
    },
    {
        title: 'Pending appointments',
        desc: 'Scheduled fittings and bespoke sessions',
        prompt: 'What appointments are scheduled or pending for today?',
        icon: Calendar,
    },
    {
        title: 'Suit and tuxedo lookup',
        desc: 'Explore stock, sizes, variants and prices',
        prompt: 'Search for all suit, tuxedo, and blazer products in inventory.',
        icon: ShoppingBag,
    },
];

function renderInline(text) {
    if (!text) return '';

    const parts = String(text).split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);

    return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return (
                <strong key={i} className="font-semibold text-foreground">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
                <em key={i} className="italic text-foreground/90">
                    {part.slice(1, -1)}
                </em>
            );
        }
        if (part.startsWith('`') && part.endsWith('`')) {
            return (
                <code
                    key={i}
                    className="bg-muted px-1.5 py-0.5 font-mono text-[12.5px] text-foreground"
                >
                    {part.slice(1, -1)}
                </code>
            );
        }
        return part;
    });
}

function renderTableCell(cell) {
    const trimmed = (cell || '').trim();

    if (!trimmed) {
        return <span className="text-muted-foreground/40">-</span>;
    }

    const lower = trimmed.toLowerCase();

    // Semantic state only - these carry real meaning in the data.
    const positive = ['active', 'yes', 'completed', 'done', 'approved'];
    const caution = ['low stock', 'pending', 'processing'];
    const negative = [
        'out of stock',
        'cancelled',
        'no',
        'inactive',
        'void',
        'refunded',
    ];

    if (positive.includes(lower)) {
        return (
            <span className="inline-flex bg-secondary px-1.5 py-0.5 text-[11.5px] font-medium text-foreground">
                {trimmed}
            </span>
        );
    }
    if (caution.includes(lower)) {
        return (
            <span className="inline-flex bg-secondary px-1.5 py-0.5 text-[11.5px] font-medium text-muted-foreground">
                {trimmed}
            </span>
        );
    }
    if (negative.includes(lower)) {
        return (
            <span className="inline-flex bg-secondary px-1.5 py-0.5 text-[11.5px] font-medium text-destructive">
                {trimmed}
            </span>
        );
    }

    if (/^\$\s*[\d,]+(\.\d{2})?$/.test(trimmed)) {
        return (
            <span className="font-mono text-[12.5px] font-medium tabular-nums text-foreground">
                {trimmed}
            </span>
        );
    }

    if (/^#\d+$/.test(trimmed)) {
        return (
            <span className="font-mono text-[12px] text-muted-foreground">
                {trimmed}
            </span>
        );
    }

    return renderInline(trimmed);
}

function MarkdownTable({ headers, rows, idKey }) {
    const [copied, setCopied] = useState(false);

    const generateCsv = () => {
        const cleanCell = (val) => {
            if (val === null || val === undefined) return '';
            let str = String(val).trim();
            str = str
                .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
                .replace(/[*_`]/g, '');
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        };

        const headerLine = headers.map(cleanCell).join(',');
        const rowLines = rows.map((r) => {
            const cells = Array.isArray(r.cells)
                ? r.cells
                : Array.isArray(r)
                  ? r
                  : [r];
            return cells.map(cleanCell).join(',');
        });

        return [headerLine, ...rowLines].join('\n');
    };

    const handleCopyCsv = () => {
        navigator.clipboard.writeText(generateCsv());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownloadCsv = () => {
        const blob = new Blob([generateCsv()], {
            type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `attire_table_export_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div
            key={idKey}
            className="group/table my-4 overflow-hidden border border-border"
        >
            <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-3 py-1.5">
                <span className="text-[11.5px] text-muted-foreground">
                    {rows.length} {rows.length === 1 ? 'row' : 'rows'}
                </span>

                <div className="flex items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover/table:opacity-100">
                    <button
                        type="button"
                        onClick={handleCopyCsv}
                        className="inline-flex h-7 items-center gap-1.5 px-2 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                        {copied ? (
                            <Check size={12} className="text-primary" />
                        ) : (
                            <Copy size={12} />
                        )}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleDownloadCsv}
                        className="inline-flex h-7 items-center gap-1.5 px-2 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                        <Download size={12} />
                        <span>CSV</span>
                    </button>
                </div>
            </div>

            <div className="max-w-full overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left">
                    <thead>
                        <tr className="border-b border-border">
                            {headers.map((cell, cIdx) => (
                                <th
                                    key={cIdx}
                                    className="whitespace-nowrap px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                                >
                                    {renderInline(cell)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, rIdx) => {
                            const cells = Array.isArray(row.cells)
                                ? row.cells
                                : Array.isArray(row)
                                  ? row
                                  : [row];

                            return (
                                <tr
                                    key={rIdx}
                                    className="border-b border-border/60 transition-colors last:border-0 hover:bg-muted/40"
                                >
                                    {cells.map((cell, cIdx) => (
                                        <td
                                            key={cIdx}
                                            className="px-3 py-2.5 text-[13px] text-foreground/90"
                                        >
                                            {renderTableCell(cell)}
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function getFollowUpChips(content) {
    const text = (content || '').toLowerCase();
    const chips = [];

    if (
        text.includes('product') ||
        text.includes('stock') ||
        text.includes('inventory') ||
        text.includes('item')
    ) {
        chips.push({
            label: 'Check low stock items',
            prompt: 'List all products that are currently low in stock or out of stock.',
        });
        chips.push({
            label: 'Search suits and tuxedos',
            prompt: 'Search for all suit, tuxedo, and blazer products in inventory.',
        });
    } else if (
        text.includes('sales') ||
        text.includes('order') ||
        text.includes('revenue') ||
        text.includes('invoice')
    ) {
        chips.push({
            label: "Today's sales breakdown",
            prompt: "Give me a detailed breakdown of today's orders, revenue, and refunds.",
        });
        chips.push({
            label: 'Monthly sales target',
            prompt: 'Show current month sales target and actual performance.',
        });
    } else if (
        text.includes('customer') ||
        text.includes('client') ||
        text.includes('profile')
    ) {
        chips.push({
            label: 'Recent customers',
            prompt: 'Search and list recently active customers.',
        });
        chips.push({
            label: 'Gift requests',
            prompt: 'List any pending or processing customer gift requests.',
        });
    } else if (
        text.includes('appointment') ||
        text.includes('fitting') ||
        text.includes('bespoke')
    ) {
        chips.push({
            label: "Today's appointments",
            prompt: 'What appointments are scheduled or pending for today?',
        });
        chips.push({
            label: 'Alteration orders',
            prompt: 'Show all alteration orders.',
        });
    } else {
        chips.push({
            label: "Today's pulse",
            prompt: "Show me today's overview stats, revenue, and order volume.",
        });
        chips.push({
            label: 'Low stock watchlist',
            prompt: 'List all active products that are low in stock or out of stock.',
        });
    }

    return chips.slice(0, 2);
}

function MarkdownRenderer({ content }) {
    if (!content) return null;

    // Strip any tool-call markup a model may leak into the content field.
    const sanitized = String(content)
        .replace(
            /<function\s*[=:]\s*[A-Za-z0-9_.\-]+\s*>[\s\S]*?(?:<\/function>|$)/gi,
            ''
        )
        .replace(
            /<\/?(?:tool_calls?|tool_call|function|parameter|arg_key|arg_value)(?::[a-f0-9]+)?(?:\s*[=:]\s*[^>\s]*)?>/gi,
            ''
        )
        .trim();

    if (!sanitized) return null;

    const lines = sanitized.split('\n');
    const elements = [];
    let tableRows = [];
    let inTable = false;
    let listItems = [];
    let inList = false;

    const flushTable = (key) => {
        if (tableRows.length === 0) return;

        const headerRow = tableRows[0];
        const bodyRows = tableRows.slice(1).filter((r) => !r.isSeparator);

        elements.push(
            <MarkdownTable
                key={`table-${key}`}
                idKey={`table-${key}`}
                headers={headerRow.cells}
                rows={bodyRows}
            />
        );

        tableRows = [];
        inTable = false;
    };

    const flushList = (key) => {
        if (listItems.length === 0) return;

        // Auto-convert structured pipe list items into a table.
        const pipeItems = listItems.filter(
            (it) => (it.match(/\|/g) || []).length >= 2
        );

        if (
            pipeItems.length >= 2 &&
            pipeItems.length >= listItems.length * 0.6
        ) {
            const rows = listItems.map((item) => {
                if ((item.match(/\|/g) || []).length < 2) return [item];
                return item.split('|').map((part) => part.trim());
            });

            const colCount = Math.max(...rows.map((r) => r.length));
            const defaultHeaders = [
                'Item',
                'SKU',
                'Stock',
                'Price',
                'Category',
                'Status',
                'Notes',
            ];

            elements.push(
                <MarkdownTable
                    key={`pipe-table-${key}`}
                    idKey={`pipe-table-${key}`}
                    headers={defaultHeaders.slice(0, colCount)}
                    rows={rows}
                />
            );

            listItems = [];
            inList = false;
            return;
        }

        elements.push(
            <ul
                key={`list-${key}`}
                className="my-3 list-disc space-y-1.5 pl-5 marker:text-muted-foreground/60"
            >
                {listItems.map((item, idx) => (
                    <li key={idx} className="pl-0.5 leading-7">
                        {renderInline(item)}
                    </li>
                ))}
            </ul>
        );

        listItems = [];
        inList = false;
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        const isTableLine =
            (trimmed.startsWith('|') &&
                (trimmed.match(/\|/g) || []).length >= 1) ||
            (!trimmed.startsWith('- ') &&
                !trimmed.startsWith('* ') &&
                (trimmed.match(/\|/g) || []).length >= 2);

        if (isTableLine) {
            if (inList) flushList(i);
            inTable = true;

            let rawCells = trimmed;
            if (rawCells.startsWith('|')) rawCells = rawCells.slice(1);
            if (rawCells.endsWith('|')) rawCells = rawCells.slice(0, -1);

            const cells = rawCells.split('|').map((c) => c.trim());
            const isSeparator =
                cells.length > 0 && cells.every((c) => /^[:\s-]+$/.test(c));
            tableRows.push({ cells, isSeparator });
            continue;
        } else if (inTable) {
            flushTable(i);
        }

        if (
            trimmed.startsWith('- ') ||
            trimmed.startsWith('* ') ||
            trimmed.startsWith('• ')
        ) {
            inList = true;
            listItems.push(trimmed.slice(2));
            continue;
        } else if (inList) {
            flushList(i);
        }

        if (trimmed.startsWith('### ')) {
            elements.push(
                <h4
                    key={i}
                    className="mb-1.5 mt-5 text-[13px] font-semibold text-foreground"
                >
                    {renderInline(trimmed.slice(4))}
                </h4>
            );
            continue;
        }

        if (trimmed.startsWith('## ')) {
            elements.push(
                <h3
                    key={i}
                    className="mb-2 mt-6 text-[15px] font-semibold text-foreground first:mt-0"
                >
                    {renderInline(trimmed.slice(3))}
                </h3>
            );
            continue;
        }

        if (!trimmed) {
            elements.push(<div key={i} className="h-2.5" />);
            continue;
        }

        if (trimmed.startsWith('⚠') || trimmed.startsWith('Note:')) {
            const body = trimmed
                .replace(/^⚠️?\s*/, '')
                .replace(/^Note:\s*/, '');

            elements.push(
                <div
                    key={i}
                    className="my-3 border-l-2 border-l-destructive bg-secondary px-4 py-2.5 text-[13.5px] text-foreground"
                >
                    {renderInline(body)}
                </div>
            );
            continue;
        }

        elements.push(
            <p key={i} className="leading-7">
                {renderInline(trimmed)}
            </p>
        );
    }

    if (inTable) flushTable(lines.length);
    if (inList) flushList(lines.length);

    return <div className="space-y-1">{elements}</div>;
}

export default function AiAgentChat() {
    const { user, activeOutlet, OUTLET_CONFIG } = useAdmin() || {};
    const outletInfo = OUTLET_CONFIG?.[activeOutlet] || {
        label: 'Attire Lounge',
    };
    const outletLogo =
        outletInfo.logo ||
        'https://bucket-production-4ca0.up.railway.app/product-assets/uploads/asset/ALO.png';

    const chatKey = `attire_ai_chat_${user?.id || 'admin'}_${activeOutlet || 'attire_lounge'}`;

    const [modelSettings, setModelSettings] = useState({
        api_base: 'https://openrouter.ai/api/v1',
        model: '',
        available_models: [],
    });
    const [modelPanelOpen, setModelPanelOpen] = useState(false);
    const [savingModel, setSavingModel] = useState(false);

    const [messages, setMessages] = useState(() => {
        try {
            const saved = localStorage.getItem(chatKey);
            if (saved) return JSON.parse(saved);
            const legacy = localStorage.getItem('attire_ai_chat_history');
            return legacy ? JSON.parse(legacy) : [];
        } catch (e) {
            return [];
        }
    });

    const [inputValue, setInputValue] = useState('');
    const [promptHistory, setPromptHistory] = useState([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [draftInput, setDraftInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [thinkingText, setThinkingText] = useState(
        'Evaluating query and preparing tools...'
    );
    const [liveTools, setLiveTools] = useState([]);
    const [language, setLanguage] = useState(() => {
        try {
            return (
                localStorage.getItem(
                    `attire_ai_language_${user?.id || 'admin'}`
                ) ||
                localStorage.getItem('attire_ai_language') ||
                'en'
            );
        } catch (e) {
            return 'en';
        }
    });
    const [isListening, setIsListening] = useState(false);
    const [copiedIndex, setCopiedIndex] = useState(null);
    const [confirmClear, setConfirmClear] = useState(false);
    const [showScrollTop, setShowScrollTop] = useState(false);

    const abortRef = useRef(null);
    const { toast } = useToast();
    const listRef = useRef(null);
    const bottomRef = useRef(null);
    const textareaRef = useRef(null);
    const reduceMotion = useReducedMotion();

    // Re-sync history when the account or active outlet changes.
    useEffect(() => {
        try {
            const saved = localStorage.getItem(chatKey);
            setMessages(saved ? JSON.parse(saved) : []);
        } catch (e) {
            setMessages([]);
        }
    }, [user?.id, activeOutlet]);

    useEffect(() => {
        try {
            localStorage.setItem(
                `attire_ai_language_${user?.id || 'admin'}`,
                language
            );
            localStorage.setItem('attire_ai_language', language);
        } catch (e) {}
    }, [language, user?.id]);

    useEffect(() => {
        try {
            localStorage.setItem(chatKey, JSON.stringify(messages));
        } catch (e) {
            console.error('Failed to save chat history', e);
        }
    }, [messages, user?.id, activeOutlet]);

    const scrollToBottom = useCallback((behavior = 'smooth') => {
        if (bottomRef.current) {
            bottomRef.current.scrollIntoView({ behavior, block: 'end' });
        } else if (listRef.current) {
            listRef.current.scrollTo({
                top: listRef.current.scrollHeight,
                behavior,
            });
        }
    }, []);

    const loadAiSettings = useCallback(async () => {
        try {
            const token =
                localStorage.getItem('admin_token') ||
                sessionStorage.getItem('admin_token');

            const res = await fetch('/api/v1/admin/ai/settings', {
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
            });

            if (!res.ok) return;

            const data = await res.json();
            if (data?.success) {
                setModelSettings({
                    api_base: data.api_base || 'https://openrouter.ai/api/v1',
                    model: data.model || '',
                    available_models: data.available_models || [],
                });
            }
        } catch (e) {
            console.error('Failed to load AI settings', e);
        }
    }, []);

    useEffect(() => {
        loadAiSettings();
    }, [loadAiSettings]);

    useEffect(() => {
        if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight;
        }
    }, [messages]);

    useEffect(() => {
        if (!loading) return;

        scrollToBottom('smooth');
        const timers = [
            setTimeout(() => scrollToBottom('smooth'), 80),
            setTimeout(() => scrollToBottom('smooth'), 220),
        ];

        return () => timers.forEach(clearTimeout);
    }, [loading, scrollToBottom]);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto';
            textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
        }
    }, [inputValue]);

    useEffect(() => {
        const onGlobalKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                textareaRef.current?.focus();
            }
        };

        window.addEventListener('keydown', onGlobalKeyDown);
        return () => window.removeEventListener('keydown', onGlobalKeyDown);
    }, []);

    useEffect(() => {
        const container = listRef.current;
        if (!container) return;

        const onScroll = () => setShowScrollTop(container.scrollTop > 480);

        container.addEventListener('scroll', onScroll, { passive: true });
        return () => container.removeEventListener('scroll', onScroll);
    }, []);

    const handleVoiceInput = () => {
        if (
            !('webkitSpeechRecognition' in window) &&
            !('SpeechRecognition' in window)
        ) {
            toast.error('Voice dictation is not supported in this browser.');
            return;
        }

        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            setIsListening(true);
            toast('Listening. Speak now.');
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setInputValue((prev) =>
                prev ? `${prev} ${transcript}` : transcript
            );
            setIsListening(false);
        };

        recognition.onerror = () => {
            setIsListening(false);
            toast.error('Voice recognition stopped.');
        };

        recognition.onend = () => setIsListening(false);

        recognition.start();
    };

    const handleSendMessage = async (textToSend = inputValue) => {
        const text = (
            typeof textToSend === 'string' ? textToSend : inputValue
        ).trim();
        if (!text || loading) return;

        const timeStr = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
        });
        const next = [
            ...messages,
            { role: 'user', content: text, timestamp: timeStr },
        ];

        setPromptHistory((prev) =>
            [text, ...prev.filter((p) => p !== text)].slice(0, 50)
        );
        setHistoryIndex(-1);
        setDraftInput('');

        setInputValue('');
        if (textareaRef.current) textareaRef.current.style.height = 'auto';

        setThinkingText('Evaluating query and preparing database tools...');
        setLiveTools([]);
        setMessages(next);
        setLoading(true);

        if (abortRef.current) abortRef.current.abort();

        const controller = new AbortController();
        abortRef.current = controller;

        const token =
            localStorage.getItem('admin_token') ||
            sessionStorage.getItem('admin_token');
        const outlet =
            localStorage.getItem('admin_outlet_slug') || 'attire_lounge';

        try {
            const response = await fetch('/api/v1/admin/ai/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'text/event-stream',
                    'X-Active-Outlet': outlet,
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    messages: next.map(({ role, content }) => ({
                        role,
                        content,
                    })),
                    language,
                    outlet,
                    stream: true,
                }),
                signal: controller.signal,
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(
                    errorData.message || `HTTP error ${response.status}`
                );
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let finalReply = '';
            let finalToolCalls = [];

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });

                const lines = buffer.split('\n');
                buffer = lines.pop();

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed || !trimmed.startsWith('data:')) continue;

                    const jsonStr = trimmed.slice(5).trim();
                    if (!jsonStr) continue;

                    try {
                        const eventData = JSON.parse(jsonStr);

                        if (eventData.type === 'status') {
                            setThinkingText(eventData.message || 'Thinking...');
                        } else if (eventData.type === 'tool_start') {
                            setLiveTools((prev) => [
                                ...prev,
                                {
                                    name: eventData.name,
                                    args: eventData.args,
                                    status: 'running',
                                    started_at: Date.now(),
                                    tool_call_id: eventData.tool_call_id,
                                },
                            ]);
                        } else if (eventData.type === 'tool_end') {
                            setLiveTools((prev) =>
                                prev.map((t) =>
                                    (t.tool_call_id ===
                                        eventData.tool_call_id ||
                                        t.name === eventData.name) &&
                                    t.status === 'running'
                                        ? {
                                              ...t,
                                              status: 'done',
                                              duration_ms:
                                                  eventData.duration_ms,
                                              summary: eventData.summary,
                                          }
                                        : t
                                )
                            );
                        } else if (eventData.type === 'done') {
                            finalReply = eventData.reply || '';
                            finalToolCalls = eventData.tool_calls || [];
                        } else if (eventData.type === 'error') {
                            throw new Error(
                                eventData.message ||
                                    'An error occurred during AI processing.'
                            );
                        }
                    } catch (err) {
                        // Skip malformed individual SSE events.
                    }
                }
            }

            const assistantTime = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
            });

            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content:
                        finalReply ||
                        'I processed your request but received an empty response.',
                    timestamp: assistantTime,
                    tool_calls: finalToolCalls,
                },
            ]);
        } catch (error) {
            if (error.name === 'AbortError') return;

            const errorMsg =
                error.message || 'Failed to communicate with the AI agent.';
            toast.error(errorMsg);

            setMessages((prev) => [
                ...prev,
                {
                    role: 'assistant',
                    content: `**Request error.** ${errorMsg}`,
                    timestamp: new Date().toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                    }),
                },
            ]);
        } finally {
            setLoading(false);
            setLiveTools([]);
            abortRef.current = null;
        }
    };

    const onKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
            return;
        }

        if (e.key === 'ArrowUp') {
            const isAtStart =
                textareaRef.current?.selectionStart === 0 &&
                textareaRef.current?.selectionEnd === 0;

            if (isAtStart && promptHistory.length > 0) {
                e.preventDefault();
                if (historyIndex === -1) setDraftInput(inputValue);

                const nextIdx = Math.min(
                    historyIndex + 1,
                    promptHistory.length - 1
                );
                setHistoryIndex(nextIdx);
                setInputValue(promptHistory[nextIdx]);
            }
        } else if (e.key === 'ArrowDown') {
            if (historyIndex >= 0) {
                e.preventDefault();

                const nextIdx = historyIndex - 1;
                setHistoryIndex(nextIdx);
                setInputValue(
                    nextIdx === -1 ? draftInput : promptHistory[nextIdx]
                );
            }
        }
    };

    const handleModelChange = async () => {
        if (!modelSettings.model) return;

        try {
            setSavingModel(true);

            const token =
                localStorage.getItem('admin_token') ||
                sessionStorage.getItem('admin_token');

            const res = await fetch('/api/v1/admin/ai/settings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                    api_base: modelSettings.api_base,
                    model: modelSettings.model,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.success) {
                throw new Error(
                    data?.message || 'Unable to update the AI model.'
                );
            }

            setModelPanelOpen(false);
            toast.success(`Model set to ${data.model}`);
        } catch (error) {
            toast.error(error.message || 'Could not update the AI model.');
        } finally {
            setSavingModel(false);
        }
    };

    const clearChat = () => {
        if (!confirmClear) {
            setConfirmClear(true);
            setTimeout(() => setConfirmClear(false), 2500);
            return;
        }

        setMessages([]);
        localStorage.removeItem(chatKey);
        localStorage.removeItem('attire_ai_chat_history');
        setConfirmClear(false);
        toast.success('Started a new chat.');
    };

    const handleRetry = (idx) => {
        const previousUserMsg = [...messages.slice(0, idx)]
            .reverse()
            .find((m) => m.role === 'user');
        if (previousUserMsg) handleSendMessage(previousUserMsg.content);
    };

    const copyMessage = (content, index) => {
        navigator.clipboard.writeText(content);
        setCopiedIndex(index);
        toast.success('Copied to clipboard');
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const deleteMessage = (idx) => {
        setMessages((prev) => prev.filter((_, i) => i !== idx));
        toast.success('Message removed.');
    };

    const exportChat = () => {
        if (messages.length === 0) {
            toast.error('No messages to export.');
            return;
        }

        const lines = messages.map((m) => {
            const role = m.role === 'user' ? 'You' : `${outletInfo.label} AI`;
            return `[${m.timestamp || '-'}] ${role}:\n${m.content}\n`;
        });

        const blob = new Blob([lines.join('\n---\n\n')], {
            type: 'text/plain',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${outletInfo.label.replace(/\s+/g, '_')}_AI_Chat_${new Date()
            .toISOString()
            .slice(0, 10)}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Chat exported.');
    };

    const stopGeneration = () => {
        if (abortRef.current) {
            abortRef.current.abort();
            abortRef.current = null;
        }
        setLoading(false);
        setLiveTools([]);
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 17) return 'Good afternoon';
        return 'Good evening';
    };

    const iconButton =
        'inline-flex h-8 w-8 items-center justify-center text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:outline-none';

    const modelShortName =
        (modelSettings.model || '').split('/').pop() || 'Model';

    return (
        <div className="relative flex h-full w-full flex-col overflow-hidden bg-background text-foreground">
            {/* Header */}
            <header className="z-10 flex shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 py-3 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                    <img
                        src={outletLogo}
                        alt=""
                        className="h-6 w-auto max-w-[30px] shrink-0 object-contain"
                    />
                    <h1 className="truncate font-serif text-[17px] leading-tight">
                        {outletInfo.label} AI
                    </h1>
                    {modelShortName && modelShortName !== 'Model' && (
                        <span className="hidden truncate border border-border px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground sm:inline">
                            {modelShortName}
                        </span>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                    <button
                        type="button"
                        onClick={() => {
                            const next = language === 'en' ? 'km' : 'en';
                            setLanguage(next);
                            toast.info(next === 'km' ? 'Khmer' : 'English');
                        }}
                        className="inline-flex h-8 items-center px-2 text-[11px] font-semibold tracking-wide text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                        title={
                            language === 'en'
                                ? 'Switch to Khmer'
                                : 'Switch to English'
                        }
                    >
                        {language === 'en' ? 'EN' : 'KH'}
                    </button>

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setModelPanelOpen((v) => !v)}
                            className="inline-flex h-8 items-center gap-1 px-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                            title="Model settings"
                        >
                            <span className="hidden max-w-[130px] truncate text-[11px] font-medium sm:inline">
                                {modelShortName}
                            </span>
                            <ChevronDown size={13} />
                        </button>

                        <AnimatePresence>
                            {modelPanelOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-20"
                                        onClick={() => setModelPanelOpen(false)}
                                    />
                                    <motion.div
                                        initial={
                                            reduceMotion
                                                ? false
                                                : { opacity: 0, y: -4 }
                                        }
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={
                                            reduceMotion
                                                ? undefined
                                                : { opacity: 0, y: -4 }
                                        }
                                        transition={{ duration: 0.14 }}
                                        className="absolute right-0 top-full z-30 mt-1.5 w-[19rem] border border-border bg-popover p-3 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]"
                                    >
                                        <div className="mb-3 flex items-center justify-between">
                                            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                                Model
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setModelPanelOpen(false)
                                                }
                                                className="p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                            >
                                                <X size={13} />
                                            </button>
                                        </div>

                                        <div className="space-y-2.5">
                                            <label className="block">
                                                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                                    Provider URL
                                                </span>
                                                <input
                                                    value={
                                                        modelSettings.api_base
                                                    }
                                                    onChange={(e) =>
                                                        setModelSettings(
                                                            (prev) => ({
                                                                ...prev,
                                                                api_base:
                                                                    e.target
                                                                        .value,
                                                            })
                                                        )
                                                    }
                                                    className="h-[40px] w-full border border-border bg-secondary px-2.5 text-[12px] text-foreground outline-none transition-colors duration-150 focus:border-foreground/40"
                                                />
                                            </label>

                                            <label className="block">
                                                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">
                                                    Model
                                                </span>
                                                <HouseSelect
                                                    id="ai-model"
                                                    ariaLabel="Model"
                                                    variant="control"
                                                    value={modelSettings.model}
                                                    onChange={(v) =>
                                                        setModelSettings(
                                                            (prev) => ({
                                                                ...prev,
                                                                model: v,
                                                            })
                                                        )
                                                    }
                                                    options={(
                                                        modelSettings.available_models ||
                                                        []
                                                    ).map((option) => ({
                                                        label: option,
                                                        value: option,
                                                    }))}
                                                    placeholder="Pick a model"
                                                />
                                            </label>

                                            <button
                                                type="button"
                                                onClick={handleModelChange}
                                                disabled={savingModel}
                                                className="h-[40px] w-full bg-primary text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:opacity-50"
                                            >
                                                {savingModel
                                                    ? 'Saving...'
                                                    : 'Save'}
                                            </button>
                                        </div>
                                    </motion.div>
                                </>
                            )}
                        </AnimatePresence>
                    </div>

                    {messages.length > 0 && (
                        <button
                            type="button"
                            onClick={exportChat}
                            className={iconButton}
                            title="Export conversation"
                        >
                            <Download size={15} />
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={clearChat}
                        className={`inline-flex h-8 items-center gap-1.5 px-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                            confirmClear
                                ? 'text-destructive hover:bg-secondary'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                        title={
                            confirmClear ? 'Click again to confirm' : 'New chat'
                        }
                    >
                        {confirmClear ? (
                            <Trash2 size={14} />
                        ) : (
                            <PlusCircle size={15} />
                        )}
                        <span className="hidden sm:inline">
                            {confirmClear ? 'Confirm' : 'New'}
                        </span>
                    </button>
                </div>
            </header>

            {/* Conversation */}
            <div
                ref={listRef}
                className="flex-1 overflow-y-auto overflow-x-hidden"
            >
                <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 py-6 sm:px-6">
                    {messages.length === 0 ? (
                        <div className="my-auto flex flex-col items-center py-6 text-center">
                            <motion.div
                                initial={
                                    reduceMotion ? false : { opacity: 0, y: 8 }
                                }
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.3,
                                    ease: [0.16, 1, 0.3, 1],
                                }}
                                className="flex w-full flex-col items-center"
                            >
                                <img
                                    src={outletLogo}
                                    alt=""
                                    className="mb-5 h-11 w-auto max-w-[90px] object-contain"
                                />

                                <h2 className="font-serif text-[26px] font-semibold leading-tight tracking-tight sm:text-[28px]">
                                    {getGreeting()}
                                    {user?.name
                                        ? `, ${user.name.split(' ')[0]}`
                                        : ''}
                                </h2>

                                <p className="mt-2 max-w-sm text-[13.5px] leading-6 text-muted-foreground">
                                    Ask about sales, inventory, customers, or
                                    appointments at{' '}
                                    <span className="font-medium text-foreground">
                                        {outletInfo.label}
                                    </span>
                                    .
                                </p>
                            </motion.div>

                            <div className="mt-8 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                                {SUGGESTIONS.map((item, idx) => {
                                    const Icon = item.icon;

                                    return (
                                        <motion.button
                                            key={item.title}
                                            initial={
                                                reduceMotion
                                                    ? false
                                                    : { opacity: 0, y: 6 }
                                            }
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.24,
                                                delay: reduceMotion
                                                    ? 0
                                                    : idx * 0.04,
                                                ease: [0.16, 1, 0.3, 1],
                                            }}
                                            type="button"
                                            onClick={() => {
                                                setInputValue(item.prompt);
                                                textareaRef.current?.focus();
                                            }}
                                            className="group flex items-start gap-3 border border-border bg-card p-3 text-left transition-colors hover:border-primary/30 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                        >
                                            <Icon
                                                size={15}
                                                className="mt-0.5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                                            />
                                            <span className="min-w-0">
                                                <span className="block text-[12.5px] font-medium text-foreground">
                                                    {item.title}
                                                </span>
                                                <span className="mt-0.5 block text-[11.5px] leading-5 text-muted-foreground">
                                                    {item.desc}
                                                </span>
                                            </span>
                                        </motion.button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-7 pb-4">
                            {messages.map((m, idx) => {
                                const isUser = m.role === 'user';
                                const isLastAssistant =
                                    !isUser &&
                                    idx === messages.length - 1 &&
                                    !loading;

                                return (
                                    <motion.div
                                        key={idx}
                                        initial={
                                            reduceMotion
                                                ? false
                                                : { opacity: 0, y: 4 }
                                        }
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            duration: 0.22,
                                            ease: [0.16, 1, 0.3, 1],
                                        }}
                                        className={`group flex flex-col ${
                                            isUser ? 'items-end' : 'items-start'
                                        }`}
                                    >
                                        {isUser ? (
                                            <div className="flex max-w-[85%] flex-col items-end">
                                                <div className="border border-border bg-secondary px-3.5 py-2.5 text-[14px] leading-6 text-foreground">
                                                    <p className="whitespace-pre-wrap break-words">
                                                        {m.content}
                                                    </p>
                                                </div>

                                                <div className="mt-1.5 flex items-center gap-1 pr-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            copyMessage(
                                                                m.content,
                                                                idx
                                                            )
                                                        }
                                                        className="p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                        title="Copy"
                                                    >
                                                        {copiedIndex === idx ? (
                                                            <Check
                                                                size={12}
                                                                className="text-primary"
                                                            />
                                                        ) : (
                                                            <Copy size={12} />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            deleteMessage(idx)
                                                        }
                                                        className="p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="w-full">
                                                <div className="text-[14px] leading-7 text-foreground">
                                                    <MarkdownRenderer
                                                        content={m.content}
                                                    />
                                                </div>

                                                <div className="mt-1.5 flex items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            copyMessage(
                                                                m.content,
                                                                idx
                                                            )
                                                        }
                                                        className="p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                        title="Copy"
                                                    >
                                                        {copiedIndex === idx ? (
                                                            <Check
                                                                size={13}
                                                                className="text-primary"
                                                            />
                                                        ) : (
                                                            <Copy size={13} />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRetry(idx)
                                                        }
                                                        className="p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                        title="Retry"
                                                    >
                                                        <RotateCcw size={13} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            deleteMessage(idx)
                                                        }
                                                        className="p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>

                                                    <span className="ml-1 text-[11px] text-muted-foreground/70">
                                                        {m.timestamp}
                                                    </span>
                                                </div>

                                                {isLastAssistant && (
                                                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                                        {getFollowUpChips(
                                                            m.content
                                                        ).map((chip, cIdx) => (
                                                            <button
                                                                key={cIdx}
                                                                type="button"
                                                                onClick={() => {
                                                                    setInputValue(
                                                                        chip.prompt
                                                                    );
                                                                    textareaRef.current?.focus();
                                                                }}
                                                                className="inline-flex items-center border border-border bg-card px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                                            >
                                                                {chip.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </motion.div>
                                );
                            })}

                            {loading && (
                                <div className="w-full">
                                    <AIThinkingBlock
                                        outletName={outletInfo.label}
                                        thinkingText={thinkingText}
                                        liveTools={liveTools}
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    <div ref={bottomRef} className="h-px w-full shrink-0" />
                </div>
            </div>

            {/* Composer */}
            <div className="shrink-0 bg-background px-4 pb-4 pt-1 sm:px-6">
                <div className="mx-auto w-full max-w-3xl">
                    <div className="border border-border bg-card transition-colors duration-150 focus-within:border-foreground/40">
                        <textarea
                            ref={textareaRef}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={onKeyDown}
                            rows={1}
                            placeholder="Ask about sales, stock, or customers..."
                            className="max-h-44 w-full resize-none border-0 bg-transparent px-3.5 pb-1 pt-3 text-[14px] leading-6 text-foreground outline-none placeholder:text-muted-foreground/70 focus:outline-none focus:ring-0"
                        />

                        <div className="flex items-center justify-between gap-2 px-2 pb-2 pt-0.5">
                            <div className="flex items-center gap-0.5">
                                <button
                                    type="button"
                                    onClick={handleVoiceInput}
                                    className={`${iconButton} ${
                                        isListening ? 'text-destructive' : ''
                                    }`}
                                    title={
                                        isListening
                                            ? 'Listening'
                                            : 'Voice input'
                                    }
                                >
                                    <Mic size={15} />
                                </button>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="hidden text-[10.5px] text-muted-foreground/60 sm:inline">
                                    Enter to send
                                </span>

                                {loading ? (
                                    <button
                                        type="button"
                                        onClick={stopGeneration}
                                        className="inline-flex h-8 w-8 items-center justify-center bg-primary text-primary-foreground transition-colors duration-150 hover:opacity-90"
                                        title="Stop generating"
                                    >
                                        <Square
                                            size={12}
                                            className="fill-current"
                                        />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => handleSendMessage()}
                                        disabled={!inputValue.trim()}
                                        className={`inline-flex h-8 w-8 items-center justify-center border transition-colors duration-150 ${
                                            inputValue.trim()
                                                ? 'border-transparent bg-primary text-primary-foreground hover:opacity-90'
                                                : 'cursor-not-allowed border-border text-muted-foreground/40'
                                        }`}
                                        title="Send"
                                    >
                                        <ArrowUp size={15} />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <p className="mt-2 text-center text-[10.5px] text-muted-foreground/70">
                        The assistant reads live business data. Verify figures
                        before acting on them.
                    </p>
                </div>
            </div>

            {/* Scroll to top */}
            <AnimatePresence>
                {showScrollTop && (
                    <motion.button
                        initial={
                            reduceMotion ? false : { opacity: 0, scale: 0.9 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={
                            reduceMotion
                                ? undefined
                                : { opacity: 0, scale: 0.9 }
                        }
                        type="button"
                        onClick={() =>
                            listRef.current?.scrollTo({
                                top: 0,
                                behavior: 'smooth',
                            })
                        }
                        className="fixed bottom-32 right-6 z-20 flex h-8 w-8 items-center justify-center border border-border bg-card text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground sm:right-10"
                        title="Scroll to top"
                    >
                        <ArrowUp size={15} />
                    </motion.button>
                )}
            </AnimatePresence>
        </div>
    );
}
