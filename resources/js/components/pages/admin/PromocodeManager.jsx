import { useEffect, useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
    Copy,
    Plus,
    Pencil,
    Trash2,
    AlertTriangle,
    RefreshCw,
    CheckCircle2,
    Archive,
    Clock,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import HouseDatePicker from '../../common/HouseDatePicker';
import ModernModal from '../../common/ModernModal';
import { useConfirm } from '@/components/ui/confirm-dialog';

const API = '/api';

const MICRO =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';
const FIELD =
    'h-[46px] w-full border border-border bg-secondary px-4 text-[13.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40';
const ICON_BTN =
    'inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';

const buildPromoCode = () =>
    'PROMO-' + Math.random().toString(36).slice(2, 8).toUpperCase();

const formatDate = (iso) => {
    if (!iso) return 'Not set';
    const d = new Date(iso);
    if (isNaN(d)) return 'Not set';
    return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

const formatDiscount = (pct) => `${pct}% off`;

const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'live', label: 'Live' },
    { id: 'archived', label: 'Archived' },
];

const SORTS = [
    { id: 'newest', label: 'Expiry, newest' },
    { id: 'oldest', label: 'Expiry, oldest' },
    { id: 'discount', label: 'Discount, highest' },
];

export default function PromocodeManager() {
    const { confirm } = useConfirm();
    const [promocodes, setPromocodes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({
        name: '',
        discount_percentage: '',
        expires_at: '',
    });
    const [preview, setPreview] = useState(buildPromoCode());
    const [customMode, setCustomMode] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState(null);
    const [copied, setCopied] = useState(null);
    const [notice, setNotice] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const { data } = await axios.get(`${API}/promocodes`);
            setPromocodes(Array.isArray(data) ? data : data.promocodes || []);
        } catch (err) {
            setError(
                err.response?.data?.message || err.message || 'Request failed'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const openCreate = () => {
        setEditing(null);
        setForm({
            name: '',
            discount_percentage: '',
            expires_at: '',
            code: '',
        });
        setPreview(buildPromoCode());
        setCustomMode(false);
        setFormError(null);
        setModalOpen(true);
    };

    const openEdit = (pc) => {
        setEditing(pc);
        setCustomMode(false);
        setForm({
            name: pc.name,
            discount_percentage: String(pc.discount_percentage),
            expires_at: pc.expires_at,
        });
        setPreview(pc.code);
        setFormError(null);
        setModalOpen(true);
    };

    const closeModal = () => setModalOpen(false);

    const copyCode = async (code) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(code);
            setTimeout(
                () =>
                    setCopied((current) => (current === code ? null : current)),
                1600
            );
        } catch (_) {
            /* clipboard unavailable */
        }
    };

    const handleSave = async () => {
        const name = form.name.trim();
        const discount = parseInt(form.discount_percentage, 10);
        if (!name)
            return setFormError('Give the code a name staff will recognise.');
        if (isNaN(discount) || discount < 1 || discount > 100)
            return setFormError(
                'Discount has to be a whole number between 1 and 100.'
            );
        if (!form.expires_at)
            return setFormError('Pick the day this code stops working.');

        setFormError(null);
        setSaving(true);
        const finalCode = editing
            ? preview
            : customMode && form.code.trim()
              ? form.code.trim().toUpperCase()
              : preview;
        try {
            if (editing) {
                await axios.put(`${API}/promocodes/${editing.id}`, {
                    name,
                    discount_percentage: discount,
                    expires_at: form.expires_at,
                });
                setNotice(`${name} saved.`);
            } else {
                await axios.post(`${API}/promocodes`, {
                    name,
                    discount_percentage: discount,
                    code: finalCode,
                    expires_at: form.expires_at,
                });
                setNotice(`${finalCode} is live.`);
            }
            setTimeout(() => setNotice(null), 4000);
            setModalOpen(false);
            load();
        } catch (err) {
            setFormError(
                err.response?.data?.message || err.message || 'Save failed'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (pc) => {
        const ok = await confirm({
            title: `Delete ${pc.code}?`,
            message:
                'The code stops working immediately and cannot be recovered.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        try {
            await axios.delete(`${API}/promocodes/${pc.id}`);
            setPromocodes((prev) => prev.filter((x) => x.id !== pc.id));
            setNotice(`${pc.code} removed.`);
            setTimeout(() => setNotice(null), 4000);
        } catch (err) {
            setNotice(
                err.response?.data?.message || err.message || 'Delete failed'
            );
            setTimeout(() => setNotice(null), 6000);
        }
    };

    const now = Date.now();
    const isArchived = (pc) => new Date(pc.expires_at).getTime() < now;

    const visible = promocodes
        .filter((pc) => {
            if (filter === 'live') return !isArchived(pc);
            if (filter === 'archived') return isArchived(pc);
            return true;
        })
        .sort((a, b) => {
            if (sortBy === 'oldest')
                return new Date(a.expires_at) - new Date(b.expires_at);
            if (sortBy === 'discount')
                return b.discount_percentage - a.discount_percentage;
            return new Date(b.expires_at) - new Date(a.expires_at);
        });

    const stats = useMemo(() => {
        const live = promocodes.filter((pc) => !isArchived(pc));
        const nextWeek = now + 7 * 24 * 60 * 60 * 1000;
        return {
            total: promocodes.length,
            live: live.length,
            archived: promocodes.length - live.length,
            expiringSoon: live.filter(
                (pc) => new Date(pc.expires_at).getTime() <= nextWeek
            ).length,
        };
    }, [promocodes, now]);

    const counts = {
        all: stats.total,
        live: stats.live,
        archived: stats.archived,
    };

    const figures = [
        { label: 'Codes', value: stats.total },
        { label: 'Live', value: stats.live },
        { label: 'Ending this week', value: stats.expiringSoon },
        { label: 'Archived', value: stats.archived },
    ];

    return (
        <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
            <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Storefront
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Promo codes
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {stats.live} live · {stats.total} in all
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex h-10 items-center gap-2 self-start bg-primary px-4 text-[11px] font-medium uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90 sm:self-auto"
                >
                    <Plus size={14} strokeWidth={1.8} />
                    New code
                </button>
            </header>

            <div className="mt-4 space-y-4">
                {notice && (
                    <p className="border-l-2 border-l-primary bg-secondary px-4 py-3 text-[12.5px] text-foreground">
                        {notice}
                    </p>
                )}

                <section className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
                    {figures.map((f) => (
                        <div key={f.label} className="bg-card px-4 py-3.5">
                            <p className={MICRO}>{f.label}</p>
                            <p className="mt-1.5 text-[18px] leading-none tabular-nums text-foreground">
                                {f.value}
                            </p>
                        </div>
                    ))}
                </section>

                <section className="flex flex-col gap-3 border border-border bg-card p-2 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-px border border-border bg-border">
                        {FILTERS.map((f) => {
                            const active = filter === f.id;
                            return (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setFilter(f.id)}
                                    className={`h-8 px-3 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-card text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {f.label}
                                    <span
                                        className={`ml-1.5 tabular-nums ${
                                            active
                                                ? 'text-primary-foreground/70'
                                                : 'text-muted-foreground/70'
                                        }`}
                                    >
                                        {counts[f.id]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-2">
                        <span className={`${MICRO} px-1`}>Sort</span>
                        {SORTS.map((s) => {
                            const active = sortBy === s.id;
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setSortBy(s.id)}
                                    className={`h-8 whitespace-nowrap border px-3 text-[11px] transition-colors duration-150 ${
                                        active
                                            ? 'border-foreground/30 bg-secondary text-foreground'
                                            : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                                    }`}
                                >
                                    {s.label}
                                </button>
                            );
                        })}
                    </div>
                </section>

                {loading ? (
                    <div className="flex justify-center border border-border bg-card py-24">
                        <LumaSpin size="lg" />
                    </div>
                ) : error ? (
                    <div className="border border-border bg-card px-6 py-16 text-center">
                        <AlertTriangle
                            size={18}
                            className="mx-auto text-destructive"
                            strokeWidth={1.5}
                        />
                        <p className="mt-3 text-[13px] text-foreground">
                            Could not load the promo codes
                        </p>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                            {error}
                        </p>
                        <button
                            type="button"
                            onClick={load}
                            className="mt-4 inline-flex h-9 items-center gap-2 border border-border px-3 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                        >
                            <RefreshCw size={13} strokeWidth={1.6} />
                            Try again
                        </button>
                    </div>
                ) : visible.length === 0 ? (
                    <div className="border border-border bg-card px-6 py-16 text-center">
                        <p className="text-[13px] text-foreground">
                            {filter === 'all'
                                ? 'No promo codes yet'
                                : `Nothing ${filter} right now`}
                        </p>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                            {filter === 'all'
                                ? 'A code gives a percentage off at checkout for as long as you set.'
                                : 'Try another view.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {visible.map((pc) => {
                            const archived = isArchived(pc);
                            return (
                                <article
                                    key={pc.id}
                                    className={`flex flex-col border border-border bg-card ${
                                        archived ? 'opacity-70' : ''
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3 px-4 py-3.5">
                                        <div className="min-w-0">
                                            <h2 className="truncate text-[13.5px] text-foreground">
                                                {pc.name}
                                            </h2>
                                            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                                                {formatDiscount(
                                                    pc.discount_percentage
                                                )}
                                            </p>
                                        </div>
                                        <StatusBadge
                                            archived={archived}
                                            pc={pc}
                                        />
                                    </div>

                                    <div className="flex items-center justify-between gap-2 border-y border-border bg-secondary/40 px-4 py-3">
                                        <code className="truncate font-mono text-[15px] tracking-[0.12em] text-foreground">
                                            {pc.code}
                                        </code>
                                        <button
                                            type="button"
                                            onClick={() => copyCode(pc.code)}
                                            title="Copy promo code"
                                            aria-label={`Copy ${pc.code}`}
                                            className={ICON_BTN}
                                        >
                                            {copied === pc.code ? (
                                                <CheckCircle2
                                                    size={13}
                                                    strokeWidth={1.6}
                                                />
                                            ) : (
                                                <Copy
                                                    size={13}
                                                    strokeWidth={1.6}
                                                />
                                            )}
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-2 gap-px bg-border">
                                        <div className="bg-card px-4 py-3">
                                            <p className={MICRO}>Expires</p>
                                            <p className="mt-1.5 text-[13px] tabular-nums text-foreground">
                                                {formatDate(pc.expires_at)}
                                            </p>
                                        </div>
                                        <div className="bg-card px-4 py-3">
                                            <p className={MICRO}>Used</p>
                                            <p className="mt-1.5 text-[13px] tabular-nums text-foreground">
                                                {pc.max_usage
                                                    ? `${pc.times_used ?? 0} of ${pc.max_usage}`
                                                    : `${pc.times_used ?? 0}`}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-auto flex items-center justify-end gap-1.5 border-t border-border px-4 py-2.5">
                                        <button
                                            type="button"
                                            onClick={() => openEdit(pc)}
                                            title="Edit promo code"
                                            className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                        >
                                            <Pencil
                                                size={12}
                                                strokeWidth={1.5}
                                            />
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(pc)}
                                            title="Delete promo code"
                                            aria-label={`Delete ${pc.code}`}
                                            className="inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive"
                                        >
                                            <Trash2
                                                size={12}
                                                strokeWidth={1.5}
                                            />
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            <ModernModal
                isOpen={modalOpen}
                onClose={closeModal}
                title={editing ? 'Edit promo code' : 'New promo code'}
                maxWidth="max-w-[560px]"
            >
                <div className="space-y-[30px] bg-card p-7 sm:p-9">
                    <div>
                        <div className="mb-4 flex items-center gap-3">
                            <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                The code
                            </span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        {editing ? (
                            <div className="border border-border bg-secondary/40 px-4 py-3.5">
                                <div className="flex items-center justify-between gap-3">
                                    <code className="truncate font-mono text-[17px] tracking-[0.14em] text-foreground">
                                        {preview}
                                    </code>
                                    <button
                                        type="button"
                                        onClick={() => copyCode(preview)}
                                        title="Copy code"
                                        className={ICON_BTN}
                                    >
                                        {copied === preview ? (
                                            <CheckCircle2
                                                size={13}
                                                strokeWidth={1.6}
                                            />
                                        ) : (
                                            <Copy size={13} strokeWidth={1.6} />
                                        )}
                                    </button>
                                </div>
                                <p className="mt-2 text-[11.5px] text-muted-foreground">
                                    Locked, so redemptions already made against
                                    it stay valid.
                                </p>
                            </div>
                        ) : (
                            <div className="border border-border">
                                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                                    <div className="flex items-center gap-px border border-border bg-border">
                                        {[
                                            { id: false, label: 'Automatic' },
                                            { id: true, label: 'Write my own' },
                                        ].map((mode) => {
                                            const active =
                                                customMode === mode.id;
                                            return (
                                                <button
                                                    key={mode.label}
                                                    type="button"
                                                    onClick={() => {
                                                        if (
                                                            mode.id &&
                                                            !form.code
                                                        )
                                                            setForm((f) => ({
                                                                ...f,
                                                                code: preview,
                                                            }));
                                                        setCustomMode(mode.id);
                                                    }}
                                                    className={`h-7 px-3 text-[10.5px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                                        active
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-card text-muted-foreground hover:text-foreground'
                                                    }`}
                                                >
                                                    {mode.label}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {!customMode && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setPreview(buildPromoCode())
                                            }
                                            className="inline-flex h-7 items-center gap-1.5 text-[11px] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                        >
                                            <RefreshCw
                                                size={12}
                                                strokeWidth={1.6}
                                            />
                                            Another
                                        </button>
                                    )}
                                </div>

                                {!customMode ? (
                                    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                                        <code className="truncate font-mono text-[17px] tracking-[0.14em] text-foreground">
                                            {preview}
                                        </code>
                                        <button
                                            type="button"
                                            onClick={() => copyCode(preview)}
                                            title="Copy code"
                                            className={ICON_BTN}
                                        >
                                            {copied === preview ? (
                                                <CheckCircle2
                                                    size={13}
                                                    strokeWidth={1.6}
                                                />
                                            ) : (
                                                <Copy
                                                    size={13}
                                                    strokeWidth={1.6}
                                                />
                                            )}
                                        </button>
                                    </div>
                                ) : (
                                    <div className="px-4 py-3.5">
                                        <input
                                            value={form.code}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    code: e.target.value.toUpperCase(),
                                                })
                                            }
                                            maxLength={24}
                                            placeholder="YOUR-CODE"
                                            className="w-full border border-border bg-secondary px-4 py-3 font-mono text-[15px] tracking-[0.12em] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40"
                                        />
                                        <p className="mt-2 text-[11.5px] text-muted-foreground">
                                            Letters, numbers and hyphens.
                                            Capitalised as you type.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div>
                        <div className="mb-4 flex items-center gap-3">
                            <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                What it does
                            </span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        <div className="space-y-[22px]">
                            <div className="flex flex-col gap-2.5">
                                <label
                                    className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
                                    htmlFor="promo-name"
                                >
                                    Name
                                </label>
                                <input
                                    id="promo-name"
                                    value={form.name}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            name: e.target.value,
                                        })
                                    }
                                    placeholder="Summer sale"
                                    className={FIELD}
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-x-[20px] gap-y-[22px] sm:grid-cols-2">
                                <div className="flex flex-col gap-2.5">
                                    <label
                                        className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
                                        htmlFor="promo-discount"
                                    >
                                        Discount
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="promo-discount"
                                            type="number"
                                            min="1"
                                            max="100"
                                            value={form.discount_percentage}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    discount_percentage:
                                                        e.target.value,
                                                })
                                            }
                                            placeholder="10"
                                            className={`${FIELD} pr-9 tabular-nums`}
                                        />
                                        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px] text-muted-foreground">
                                            %
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-2.5">
                                    <label className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                        Runs until
                                    </label>
                                    <HouseDatePicker
                                        id="promo-expiry"
                                        ariaLabel="Runs until"
                                        variant="control"
                                        value={form.expires_at}
                                        placeholder="Select date"
                                        onChange={(val) =>
                                            setForm({
                                                ...form,
                                                expires_at: val,
                                            })
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {formError && (
                        <p className="border-l-2 border-l-destructive bg-secondary px-4 py-3 text-[12px] text-foreground">
                            {formError}
                        </p>
                    )}

                    <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
                        <button
                            type="button"
                            onClick={closeModal}
                            className="h-[46px] border border-border px-6 text-[10.5px] font-medium uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving}
                            className="flex h-[46px] items-center gap-2 bg-primary px-8 text-[10.5px] font-medium uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                        >
                            {saving && <LumaSpin size="sm" />}
                            {editing ? 'Save' : 'Create'}
                        </button>
                    </div>
                </div>
            </ModernModal>
        </div>
    );
}

function StatusBadge({ archived, pc }) {
    const used = pc.times_used ?? 0;
    const max = pc.max_usage ?? Infinity;
    const live = !archived && used < max;
    const label = archived ? 'Archived' : used >= max ? 'Used up' : 'Live';
    const Icon = archived ? Archive : live ? CheckCircle2 : Clock;

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] ${
                live ? 'text-foreground' : 'text-muted-foreground'
            }`}
        >
            <span
                className={`h-1.5 w-1.5 ${live ? 'bg-primary' : 'bg-muted-foreground'}`}
            />
            {label}
            <Icon size={11} strokeWidth={1.5} className="opacity-70" />
        </span>
    );
}
