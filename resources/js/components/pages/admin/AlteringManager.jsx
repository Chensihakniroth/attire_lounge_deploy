import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import {
    Search,
    X,
    Plus,
    Download,
    RefreshCw,
    Eye,
    Pencil,
    ChevronLeft,
    ChevronRight,
    Trash2,
    Send,
    Check,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import ModernModal from '../../common/ModernModal.jsx';
import HouseSelect from '../../common/HouseSelect';
import HouseDatePicker from '../../common/HouseDatePicker';
import { Field, inputBase } from './common/FormPrimitives';
import { formatDate } from '@/helpers/format';
import { downloadCSV } from '@/utils/csvExport';
import { useConfirm } from '@/components/ui/confirm-dialog';

/* ------------------------------------------------------------------ */
/*  Status                                                             */
/* ------------------------------------------------------------------ */
const STATUS = {
    pending: {
        label: 'Pending',
        dot: 'bg-muted-foreground',
        next: 'in_progress',
        nextLabel: 'In progress',
    },
    in_progress: {
        label: 'In progress',
        dot: 'bg-primary',
        next: 'ready',
        nextLabel: 'Ready',
    },
    ready: {
        label: 'Ready',
        dot: 'bg-foreground',
        next: 'completed',
        nextLabel: 'Done',
    },
    completed: {
        label: 'Done',
        dot: 'bg-foreground/30',
        next: 'pending',
        nextLabel: 'Pending',
    },
};

const STATUS_KEYS = ['all', 'pending', 'in_progress', 'ready', 'completed'];

const STATUS_OPTIONS = [
    { label: 'Pending', value: 'pending' },
    { label: 'In progress', value: 'in_progress' },
    { label: 'Ready', value: 'ready' },
    { label: 'Done', value: 'completed' },
];

const FILTER_LABELS = {
    all: 'All',
    pending: 'Pending',
    in_progress: 'In progress',
    ready: 'Ready',
    completed: 'Done',
};

const CSV_HEADERS = [
    'Customer',
    'Order No',
    'Mobile',
    'Garment / Work',
    'Status',
    'Cost ($)',
    'Ready Date',
];

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const ICON_BTN =
    'inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';
const GHOST =
    'inline-flex h-10 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';

/* ------------------------------------------------------------------ */
/*  Ready date note                                                    */
/* ------------------------------------------------------------------ */
function readyNote(dateStr) {
    if (!dateStr) return { text: 'No date', tone: 'text-muted-foreground' };
    const ready = new Date(dateStr);
    const now = new Date();
    ready.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);
    const days = Math.round((ready - now) / (1000 * 60 * 60 * 24));
    if (days < 0)
        return { text: `${Math.abs(days)}d overdue`, tone: 'text-destructive' };
    if (days === 0) return { text: 'Today', tone: 'text-foreground' };
    if (days === 1) return { text: 'Tomorrow', tone: 'text-foreground' };
    return {
        text: formatDate(dateStr, { month: 'short' }),
        tone: 'text-muted-foreground',
    };
}

const money = (v) =>
    Number(parseFloat(v || 0)).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

/* ------------------------------------------------------------------ */
/*  Row pieces                                                         */
/* ------------------------------------------------------------------ */
const StatusWord = React.memo(({ status, onAdvance }) => {
    const cfg = STATUS[status] || STATUS.pending;
    return (
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation();
                onAdvance(cfg.next);
            }}
            title={`Move to ${cfg.nextLabel}`}
            className="group inline-flex items-center gap-1.5 text-left"
        >
            <span className={`h-1.5 w-1.5 shrink-0 ${cfg.dot}`} />
            <span className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-foreground">
                {cfg.label}
            </span>
            <ChevronRight
                size={10}
                strokeWidth={2}
                className="text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100"
            />
        </button>
    );
});

const RowActions = ({ onEdit, onView }) => (
    <div
        className="flex items-center justify-end gap-1"
        onClick={(e) => e.stopPropagation()}
    >
        <button
            type="button"
            onClick={onEdit}
            title="Edit"
            className={ICON_BTN}
        >
            <Pencil size={12} strokeWidth={1.6} />
        </button>
        <button
            type="button"
            onClick={onView}
            title="View"
            className={ICON_BTN}
        >
            <Eye size={12} strokeWidth={1.6} />
        </button>
    </div>
);

const AlteringRow = React.memo(
    ({ record, selected, onSelect, onOpen, onEdit, onAdvance }) => {
        const ready = readyNote(record.ready_at);
        return (
            <tr
                className={`cursor-pointer border-b border-border transition-colors duration-150 ${
                    selected ? 'bg-secondary' : 'hover:bg-secondary/50'
                }`}
                onClick={onOpen}
            >
                <td
                    className="w-9 px-3 py-3"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        type="button"
                        onClick={onSelect}
                        aria-label="Select record"
                        aria-pressed={selected}
                        className={`grid h-4 w-4 place-items-center border transition-colors duration-150 ${
                            selected
                                ? 'border-primary bg-primary'
                                : 'border-border hover:border-foreground/40'
                        }`}
                    >
                        {selected && (
                            <Check
                                size={11}
                                strokeWidth={3}
                                className="text-primary-foreground"
                            />
                        )}
                    </button>
                </td>
                <td className="px-4 py-3">
                    <p className="truncate text-[13px] text-foreground">
                        {record.customer_name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px] text-muted-foreground">
                        {record.order_no && <span>#{record.order_no}</span>}
                        {record.mobile && (
                            <span className="truncate">{record.mobile}</span>
                        )}
                    </p>
                </td>
                <td className="hidden max-w-[240px] px-4 py-3 md:table-cell">
                    <p className="truncate text-[12px] text-foreground">
                        {record.product || 'Standard alteration'}
                    </p>
                    {record.remark && (
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            {record.remark}
                        </p>
                    )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-[12.5px] tabular-nums text-foreground">
                    ${money(record.altering_cost)}
                </td>
                <td className="px-4 py-3">
                    <StatusWord status={record.status} onAdvance={onAdvance} />
                </td>
                <td className="hidden whitespace-nowrap px-4 py-3 lg:table-cell">
                    <span
                        className={`text-[11.5px] tabular-nums ${ready.tone}`}
                    >
                        {ready.text}
                    </span>
                </td>
                <td className="w-[86px] px-4 py-3">
                    <RowActions onEdit={onEdit} onView={onOpen} />
                </td>
            </tr>
        );
    }
);

const AlteringCard = React.memo(
    ({ record, selected, onSelect, onOpen, onEdit, onAdvance }) => {
        const ready = readyNote(record.ready_at);
        return (
            <div
                className={`border bg-card ${selected ? 'border-foreground/30' : 'border-border'}`}
                onClick={onOpen}
            >
                <div className="flex items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                        <p className="truncate text-[13.5px] text-foreground">
                            {record.customer_name}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                            {record.order_no ? `#${record.order_no} · ` : ''}
                            {record.mobile || 'No number'}
                        </p>
                    </div>
                    <div
                        className="flex items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={onSelect}
                            aria-label="Select record"
                            aria-pressed={selected}
                            className={`grid h-4 w-4 place-items-center border ${
                                selected
                                    ? 'border-primary bg-primary'
                                    : 'border-border hover:border-foreground/40'
                            }`}
                        >
                            {selected && (
                                <Check
                                    size={11}
                                    strokeWidth={3}
                                    className="text-primary-foreground"
                                />
                            )}
                        </button>
                        <StatusWord
                            status={record.status}
                            onAdvance={onAdvance}
                        />
                    </div>
                </div>
                {record.product && (
                    <p className="truncate px-4 pb-2.5 text-[11.5px] text-muted-foreground">
                        {record.product}
                    </p>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
                    <span className="text-[12px] tabular-nums text-foreground">
                        ${money(record.altering_cost)}
                    </span>
                    <div className="flex items-center gap-3">
                        <span className={`text-[11px] ${ready.tone}`}>
                            {ready.text}
                        </span>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(record);
                            }}
                            title="Edit"
                            className={ICON_BTN}
                        >
                            <Pencil size={12} strokeWidth={1.6} />
                        </button>
                    </div>
                </div>
            </div>
        );
    }
);

/* ------------------------------------------------------------------ */
/*  Main                                                               */
/* ------------------------------------------------------------------ */
export default function AlteringManager() {
    const queryClient = useQueryClient();
    const { confirm } = useConfirm();

    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const [selectedDetail, setSelectedDetail] = useState(null);
    const [isAdding, setIsAdding] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [showSyncModal, setShowSyncModal] = useState(false);
    const [syncUrl, setSyncUrl] = useState('');
    const [isSyncing, setIsSyncing] = useState(false);
    const [isNotifying, setIsNotifying] = useState(null);
    const [selectedIds, setSelectedIds] = useState(() => new Set());
    const [notice, setNotice] = useState(null);
    const [noticeIsError, setNoticeIsError] = useState(false);
    const [formError, setFormError] = useState(null);

    const emptyForm = () => ({
        customer_name: '',
        order_no: '',
        mobile: '',
        product: '',
        remark: '',
        altering_cost: '',
        ready_at: '',
        start_date: new Date().toISOString().split('T')[0],
    });

    const [formData, setFormData] = useState(emptyForm());
    const [editFormData, setEditFormData] = useState({
        customer_name: '',
        order_no: '',
        mobile: '',
        product: '',
        remark: '',
        altering_cost: '',
        start_date: '',
        ready_at: '',
        status: 'pending',
    });

    const flash = useCallback((message, isError = false) => {
        setNotice(message);
        setNoticeIsError(isError);
        setTimeout(() => {
            setNotice((current) => (current === message ? null : current));
            setNoticeIsError(false);
        }, 3400);
    }, []);

    const handleOpenEdit = useCallback((record) => {
        if (!record) return;
        setFormError(null);
        setEditingRecord(record);
        setEditFormData({
            customer_name: record.customer_name || '',
            order_no: record.order_no || '',
            mobile: record.mobile || '',
            product: record.product || '',
            remark: record.remark || '',
            altering_cost: record.altering_cost || '',
            start_date: record.start_date
                ? String(record.start_date).split('T')[0]
                : '',
            ready_at: record.ready_at
                ? String(record.ready_at).split('T')[0]
                : '',
            status: record.status || 'pending',
        });
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            setSearchQuery(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    /* ---- Data ---- */
    const {
        data: alteringsData,
        isLoading,
        isFetching,
    } = useQuery({
        queryKey: ['admin-alterings', page, statusFilter, searchQuery],
        queryFn: async () => {
            const { data } = await axios.get('/api/v1/admin/alterings', {
                params: {
                    page,
                    status: statusFilter,
                    search: searchQuery || undefined,
                },
            });
            return data;
        },
        staleTime: 30000,
    });

    const alterings = alteringsData?.data || [];
    const pagination = {
        currentPage: alteringsData?.current_page || 1,
        lastPage: alteringsData?.last_page || 1,
        total: alteringsData?.total || 0,
    };

    const statusCounts = useMemo(() => {
        const c = {
            all: pagination.total,
            pending: 0,
            in_progress: 0,
            ready: 0,
            completed: 0,
        };
        alterings.forEach((a) => {
            if (c[a.status] !== undefined) c[a.status]++;
        });
        return c;
    }, [alterings, pagination.total]);

    /* ---- Mutations ---- */
    const updateMutation = useMutation({
        mutationFn: async ({ id, data }) =>
            axios.put(`/api/v1/admin/alterings/${id}`, data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['admin-alterings'] });
            if (selectedDetail && selectedDetail.id === variables.id) {
                setSelectedDetail((prev) => ({ ...prev, ...variables.data }));
            }
            flash('Record updated.');
        },
        onError: () => flash('Could not update the record.', true),
    });

    const handleSaveEdit = (e) => {
        e.preventDefault();
        setFormError(null);
        if (
            !editFormData.customer_name ||
            !editFormData.product ||
            !editFormData.altering_cost ||
            !editFormData.ready_at
        ) {
            setFormError(
                'Fill in the client, the work, the cost and the pickup date.'
            );
            return;
        }
        updateMutation.mutate(
            { id: editingRecord.id, data: editFormData },
            { onSuccess: () => setEditingRecord(null) }
        );
    };

    const deleteMutation = useMutation({
        mutationFn: async (id) => axios.delete(`/api/v1/admin/alterings/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-alterings'] });
            setSelectedDetail(null);
            flash('Record removed.');
        },
        onError: () => flash('Could not delete the record.', true),
    });

    const bulkDeleteMutation = useMutation({
        mutationFn: async (ids) =>
            axios.post('/api/v1/admin/alterings/bulk-delete', { ids }),
        onSuccess: (_, ids) => {
            queryClient.invalidateQueries({ queryKey: ['admin-alterings'] });
            setSelectedIds(new Set());
            flash(`${ids.length} records removed.`);
        },
        onError: () => flash('Could not delete the records.', true),
    });

    const createMutation = useMutation({
        mutationFn: async (data) => axios.post('/api/v1/admin/alterings', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-alterings'] });
            setIsAdding(false);
            setFormData(emptyForm());
            flash('New alteration added.');
        },
        onError: () => setFormError('Could not save the record.'),
    });

    /* ---- Selection ---- */
    const toggleSelect = useCallback((id) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const allPageSelected =
        alterings.length > 0 && alterings.every((a) => selectedIds.has(a.id));

    const toggleSelectAll = useCallback(() => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            const allSel =
                alterings.length > 0 && alterings.every((a) => next.has(a.id));
            if (allSel) alterings.forEach((a) => next.delete(a.id));
            else alterings.forEach((a) => next.add(a.id));
            return next;
        });
    }, [alterings]);

    const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

    const handleBulkStatus = useCallback(
        async (status) => {
            const ids = [...selectedIds];
            if (!ids.length) return;
            try {
                await Promise.all(
                    ids.map((id) =>
                        axios.put(`/api/v1/admin/alterings/${id}`, { status })
                    )
                );
                queryClient.invalidateQueries({
                    queryKey: ['admin-alterings'],
                });
                setSelectedIds(new Set());
                flash(
                    `${ids.length} records marked ${STATUS[status]?.label || status}.`
                );
            } catch {
                flash('The bulk update failed.', true);
            }
        },
        [selectedIds, queryClient, flash]
    );

    const handleBulkDelete = useCallback(async () => {
        const ids = [...selectedIds];
        if (!ids.length) return;
        const ok = await confirm({
            title: `Delete ${ids.length} record${ids.length === 1 ? '' : 's'}?`,
            message:
                'The alterations, the notes and the pickup dates go with them.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (ok) bulkDeleteMutation.mutate(ids);
    }, [selectedIds, confirm, bulkDeleteMutation]);

    /* ---- Notify ---- */
    const handleNotify = useCallback(
        async (id) => {
            setIsNotifying(id);
            try {
                await axios.post(`/api/v1/admin/alterings/${id}/notify`);
                queryClient.invalidateQueries({
                    queryKey: ['admin-alterings'],
                });
                flash('Client notified.');
            } catch {
                flash('Could not send the notification.', true);
            } finally {
                setIsNotifying(null);
            }
        },
        [queryClient, flash]
    );

    /* ---- Sheet sync ---- */
    const handleSync = useCallback(async () => {
        if (!syncUrl) return;
        setIsSyncing(true);
        try {
            if (window.hika?.import) {
                await window.hika.import('altering', syncUrl);
            }
            queryClient.invalidateQueries({ queryKey: ['admin-alterings'] });
            setShowSyncModal(false);
            setSyncUrl('');
            flash('Spreadsheet sync complete.');
        } catch {
            flash('The sync failed. Check the URL and try again.', true);
        } finally {
            setIsSyncing(false);
        }
    }, [syncUrl, queryClient, flash]);

    /* ---- Export ---- */
    const exportToCSV = useCallback(() => {
        const rows = alterings.map((a) => [
            a.customer_name || '',
            a.order_no || '',
            a.mobile || '',
            a.product || '',
            a.status,
            a.altering_cost || '0',
            a.ready_at || '',
        ]);
        downloadCSV(
            [CSV_HEADERS, ...rows],
            `alterations-${new Date().toISOString().split('T')[0]}.csv`
        );
        flash(`Exported ${rows.length} records.`);
    }, [alterings, flash]);

    const filters = STATUS_KEYS.map((key) => ({
        key,
        label: FILTER_LABELS[key],
        count: statusCounts[key],
        onClick: () => {
            setStatusFilter(key);
            setPage(1);
        },
        active: statusFilter === key,
    }));

    return (
        <div className="mx-auto mt-4 max-w-[1240px] px-4 pb-16 font-sans text-foreground sm:px-6">
            <header className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Sewing room
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Alterations
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {pagination.total} records
                        {statusCounts.pending > 0
                            ? ` · ${statusCounts.pending} waiting`
                            : ''}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setShowSyncModal(true)}
                        className={GHOST}
                    >
                        <RefreshCw
                            size={13}
                            strokeWidth={1.6}
                            className={isSyncing ? 'animate-spin' : ''}
                        />
                        Sync sheet
                    </button>
                    <button
                        type="button"
                        onClick={exportToCSV}
                        className={GHOST}
                    >
                        <Download size={13} strokeWidth={1.6} />
                        Export
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setFormError(null);
                            setFormData(emptyForm());
                            setIsAdding(true);
                        }}
                        className="inline-flex h-10 items-center gap-2 bg-primary px-4 text-[11px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                    >
                        <Plus size={13} strokeWidth={1.8} />
                        New record
                    </button>
                </div>
            </header>

            <div className="mt-4 space-y-4">
                {notice && (
                    <p
                        className={`border-l-2 bg-secondary px-4 py-3 text-[12.5px] text-foreground ${
                            noticeIsError
                                ? 'border-l-destructive'
                                : 'border-l-primary'
                        }`}
                    >
                        {notice}
                    </p>
                )}

                <section className="grid grid-cols-3 gap-px border border-border bg-border lg:grid-cols-5">
                    {filters.map((f) => (
                        <button
                            key={f.key}
                            type="button"
                            onClick={f.onClick}
                            aria-pressed={f.active}
                            className={`px-4 py-3.5 text-left transition-colors duration-150 ${
                                f.active
                                    ? 'bg-secondary'
                                    : 'bg-card hover:bg-secondary/60'
                            }`}
                        >
                            <p
                                className={`${MICRO} ${
                                    f.active
                                        ? 'text-foreground'
                                        : 'text-muted-foreground'
                                }`}
                            >
                                {f.label}
                            </p>
                            <p className="mt-1.5 text-[18px] leading-none tabular-nums text-foreground">
                                {f.count}
                            </p>
                        </button>
                    ))}
                </section>

                {selectedIds.size > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-secondary px-4 py-2.5">
                        <span className="text-[11px] uppercase tracking-[0.14em] text-foreground">
                            {selectedIds.size} selected
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => handleBulkStatus('in_progress')}
                                className="inline-flex h-8 items-center border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                In progress
                            </button>
                            <button
                                type="button"
                                onClick={() => handleBulkStatus('ready')}
                                className="inline-flex h-8 items-center border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                Ready
                            </button>
                            <button
                                type="button"
                                onClick={() => handleBulkStatus('completed')}
                                className="inline-flex h-8 items-center border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                Done
                            </button>
                            <button
                                type="button"
                                onClick={handleBulkDelete}
                                className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive"
                            >
                                <Trash2 size={12} strokeWidth={1.6} />
                                Delete
                            </button>
                            <button
                                type="button"
                                onClick={clearSelection}
                                title="Clear selection"
                                aria-label="Clear selection"
                                className={ICON_BTN}
                            >
                                <X size={12} strokeWidth={1.6} />
                            </button>
                        </div>
                    </div>
                )}

                <section className="flex flex-col gap-2 border border-border bg-card p-2 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative flex-1">
                        <Search
                            size={13}
                            strokeWidth={1.6}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            placeholder="Client, order number or phone"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            className="h-[46px] w-full border border-border bg-secondary pl-9 pr-8 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40"
                        />
                        {searchInput && (
                            <button
                                type="button"
                                onClick={() => setSearchInput('')}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                                <X size={13} strokeWidth={1.6} />
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() =>
                            queryClient.invalidateQueries({
                                queryKey: ['admin-alterings'],
                            })
                        }
                        title="Refresh"
                        className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                    >
                        <RefreshCw
                            size={13}
                            strokeWidth={1.6}
                            className={isFetching ? 'animate-spin' : ''}
                        />
                    </button>
                </section>

                {isLoading ? (
                    <div className="flex justify-center border border-border bg-card py-24">
                        <LumaSpin size="lg" />
                    </div>
                ) : alterings.length === 0 ? (
                    <div className="border border-border bg-card px-6 py-16 text-center">
                        <p className="text-[13px] text-foreground">
                            {searchQuery
                                ? 'Nothing matches that'
                                : 'No alterations logged'}
                        </p>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                            {searchQuery
                                ? 'Try a shorter search.'
                                : 'Add a record, or sync the shop spreadsheet.'}
                        </p>
                        {searchQuery ? (
                            <button
                                type="button"
                                onClick={() => setSearchInput('')}
                                className="mt-4 inline-flex h-9 items-center border border-border px-3 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                Clear search
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setFormError(null);
                                    setFormData(emptyForm());
                                    setIsAdding(true);
                                }}
                                className="mt-4 inline-flex h-9 items-center gap-2 bg-primary px-3 text-[11px] uppercase tracking-[0.14em] text-primary-foreground"
                            >
                                <Plus size={12} strokeWidth={1.8} />
                                New record
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="hidden border border-border bg-card md:block">
                            <table className="w-full border-collapse text-left">
                                <thead>
                                    <tr className="border-b border-border">
                                        <th className="w-9 px-3 py-2">
                                            <button
                                                type="button"
                                                onClick={toggleSelectAll}
                                                aria-label="Select all on page"
                                                aria-pressed={allPageSelected}
                                                className={`grid h-4 w-4 place-items-center border transition-colors duration-150 ${
                                                    allPageSelected
                                                        ? 'border-primary bg-primary'
                                                        : 'border-border hover:border-foreground/40'
                                                }`}
                                            >
                                                {allPageSelected && (
                                                    <Check
                                                        size={11}
                                                        strokeWidth={3}
                                                        className="text-primary-foreground"
                                                    />
                                                )}
                                            </button>
                                        </th>
                                        <th className={`px-4 py-2 ${MICRO}`}>
                                            Client
                                        </th>
                                        <th
                                            className={`hidden px-4 py-2 md:table-cell ${MICRO}`}
                                        >
                                            Garment
                                        </th>
                                        <th
                                            className={`whitespace-nowrap px-4 py-2 ${MICRO}`}
                                        >
                                            Cost
                                        </th>
                                        <th className={`px-4 py-2 ${MICRO}`}>
                                            Status
                                        </th>
                                        <th
                                            className={`hidden whitespace-nowrap px-4 py-2 lg:table-cell ${MICRO}`}
                                        >
                                            Pickup
                                        </th>
                                        <th
                                            className={`px-4 py-2 text-right ${MICRO}`}
                                        ></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {alterings.map((record) => (
                                        <AlteringRow
                                            key={record.id}
                                            record={record}
                                            selected={selectedIds.has(
                                                record.id
                                            )}
                                            onSelect={() =>
                                                toggleSelect(record.id)
                                            }
                                            onOpen={() =>
                                                setSelectedDetail(record)
                                            }
                                            onEdit={() =>
                                                handleOpenEdit(record)
                                            }
                                            onAdvance={(status) =>
                                                updateMutation.mutate({
                                                    id: record.id,
                                                    data: { status },
                                                })
                                            }
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:hidden">
                            {alterings.map((record) => (
                                <AlteringCard
                                    key={record.id}
                                    record={record}
                                    selected={selectedIds.has(record.id)}
                                    onSelect={() => toggleSelect(record.id)}
                                    onOpen={() => setSelectedDetail(record)}
                                    onEdit={handleOpenEdit}
                                    onAdvance={(status) =>
                                        updateMutation.mutate({
                                            id: record.id,
                                            data: { status },
                                        })
                                    }
                                />
                            ))}
                        </div>

                        {pagination.lastPage > 1 && (
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-[11px] tabular-nums text-muted-foreground">
                                    Page {page} of {pagination.lastPage} ·{' '}
                                    {pagination.total} in all
                                </p>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        title="Previous page"
                                        onClick={() => {
                                            setPage((p) => Math.max(1, p - 1));
                                            window.scrollTo({ top: 0 });
                                        }}
                                        disabled={page === 1}
                                        className={`${ICON_BTN} disabled:pointer-events-none disabled:opacity-40`}
                                    >
                                        <ChevronLeft
                                            size={13}
                                            strokeWidth={1.6}
                                        />
                                    </button>
                                    <button
                                        type="button"
                                        title="Next page"
                                        onClick={() => {
                                            setPage((p) =>
                                                Math.min(
                                                    pagination.lastPage,
                                                    p + 1
                                                )
                                            );
                                            window.scrollTo({ top: 0 });
                                        }}
                                        disabled={page === pagination.lastPage}
                                        className={`${ICON_BTN} disabled:pointer-events-none disabled:opacity-40`}
                                    >
                                        <ChevronRight
                                            size={13}
                                            strokeWidth={1.6}
                                        />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* ---- Detail ---- */}
            <ModernModal
                isOpen={!!selectedDetail}
                onClose={() => setSelectedDetail(null)}
                title={
                    selectedDetail ? selectedDetail.customer_name : 'Alteration'
                }
                maxWidth="max-w-[620px]"
            >
                {selectedDetail && (
                    <div className="space-y-6 bg-card p-7 sm:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                            <p className="font-mono text-[11px] text-muted-foreground">
                                {selectedDetail.order_no
                                    ? `#${selectedDetail.order_no}`
                                    : 'No order number'}
                            </p>
                            <span className="inline-flex items-center gap-1.5">
                                <span
                                    className={`h-1.5 w-1.5 ${
                                        (
                                            STATUS[selectedDetail.status] ||
                                            STATUS.pending
                                        ).dot
                                    }`}
                                />
                                <span className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-foreground">
                                    {
                                        (
                                            STATUS[selectedDetail.status] ||
                                            STATUS.pending
                                        ).label
                                    }
                                </span>
                            </span>
                        </div>

                        <div>
                            <p className={`${MICRO} mb-2`}>Move to</p>
                            <div className="grid grid-cols-4 gap-px border border-border bg-border">
                                {Object.entries(STATUS).map(([key, cfg]) => {
                                    const active =
                                        selectedDetail.status === key;
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => {
                                                updateMutation.mutate({
                                                    id: selectedDetail.id,
                                                    data: { status: key },
                                                });
                                                setSelectedDetail((d) => ({
                                                    ...d,
                                                    status: key,
                                                }));
                                            }}
                                            aria-pressed={active}
                                            className={`py-3 text-[10.5px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                                active
                                                    ? 'bg-secondary text-foreground'
                                                    : 'bg-card text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            {cfg.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-px border border-border bg-border">
                            <div className="bg-card px-4 py-3">
                                <p className={MICRO}>Phone</p>
                                <p className="mt-1 font-mono text-[12px] text-foreground">
                                    {selectedDetail.mobile || 'No number'}
                                </p>
                            </div>
                            <div className="bg-card px-4 py-3">
                                <p className={MICRO}>Cost</p>
                                <p className="mt-1 text-[12px] tabular-nums text-foreground">
                                    ${money(selectedDetail.altering_cost)}
                                </p>
                            </div>
                            <div className="bg-card px-4 py-3">
                                <p className={MICRO}>Started</p>
                                <p className="mt-1 text-[12px] text-foreground">
                                    {formatDate(selectedDetail.start_date, {
                                        fallback: 'Today',
                                        month: 'short',
                                    })}
                                </p>
                            </div>
                            <div className="bg-card px-4 py-3">
                                <p className={MICRO}>Pickup</p>
                                <p className="mt-1 text-[12px] text-foreground">
                                    {formatDate(selectedDetail.ready_at, {
                                        fallback: 'Not set',
                                        month: 'short',
                                    })}
                                </p>
                            </div>
                        </div>

                        <div>
                            <p className={MICRO}>The work</p>
                            <p className="mt-1.5 text-[13px] leading-[1.7] text-foreground">
                                {selectedDetail.product ||
                                    'Standard alteration'}
                            </p>
                        </div>

                        {selectedDetail.remark && (
                            <div>
                                <p className={MICRO}>Notes</p>
                                <p className="mt-1.5 text-[12.5px] leading-[1.7] text-muted-foreground">
                                    {selectedDetail.remark}
                                </p>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                            <button
                                type="button"
                                onClick={async () => {
                                    const ok = await confirm({
                                        title: 'Delete this record?',
                                        message:
                                            'The alteration, the notes and the pickup date go with it.',
                                        confirmLabel: 'Delete',
                                        cancelLabel: 'Cancel',
                                        danger: true,
                                    });
                                    if (ok)
                                        deleteMutation.mutate(
                                            selectedDetail.id
                                        );
                                }}
                                className="inline-flex h-10 items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:text-destructive"
                            >
                                <Trash2 size={12} strokeWidth={1.6} />
                                Delete
                            </button>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleOpenEdit(selectedDetail)
                                    }
                                    className="inline-flex h-[46px] items-center gap-2 border border-border px-4 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                >
                                    <Pencil size={12} strokeWidth={1.6} />
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleNotify(selectedDetail.id)
                                    }
                                    disabled={isNotifying === selectedDetail.id}
                                    className="inline-flex h-[46px] items-center gap-2 border border-border px-4 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
                                >
                                    {isNotifying === selectedDetail.id ? (
                                        <RefreshCw
                                            size={12}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <Send size={12} strokeWidth={1.6} />
                                    )}
                                    Notify
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedDetail(null)}
                                    className="inline-flex h-[46px] items-center bg-primary px-6 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </ModernModal>

            {/* ---- New ---- */}
            <ModernModal
                isOpen={isAdding}
                onClose={() => setIsAdding(false)}
                title="New alteration"
                maxWidth="max-w-[620px]"
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        setFormError(null);
                        if (
                            !formData.customer_name ||
                            !formData.product ||
                            !formData.altering_cost ||
                            !formData.ready_at
                        ) {
                            setFormError(
                                'Fill in the client, the work, the cost and the pickup date.'
                            );
                            return;
                        }
                        createMutation.mutate(formData);
                    }}
                    className="space-y-[26px] bg-card p-7 sm:p-8"
                >
                    <div className="grid grid-cols-1 gap-x-5 gap-y-[22px] sm:grid-cols-2">
                        <Field label="Client">
                            <input
                                type="text"
                                value={formData.customer_name}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        customer_name: e.target.value,
                                    })
                                }
                                className={inputBase}
                                placeholder="Customer name"
                            />
                        </Field>
                        <Field label="Phone">
                            <input
                                type="text"
                                value={formData.mobile}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        mobile: e.target.value,
                                    })
                                }
                                className={`${inputBase} tabular-nums`}
                                placeholder="012 345 678"
                            />
                        </Field>
                        <Field label="Order number">
                            <input
                                type="text"
                                value={formData.order_no}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        order_no: e.target.value,
                                    })
                                }
                                className={`${inputBase} font-mono`}
                                placeholder="INV-2026-001"
                            />
                        </Field>
                        <Field label="Cost (USD)">
                            <input
                                type="number"
                                step="0.01"
                                value={formData.altering_cost}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        altering_cost: e.target.value,
                                    })
                                }
                                className={`${inputBase} tabular-nums`}
                                placeholder="35.00"
                            />
                        </Field>
                    </div>

                    <Field label="The work">
                        <textarea
                            rows={3}
                            value={formData.product}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    product: e.target.value,
                                })
                            }
                            className={`${inputBase} resize-none leading-[1.6]`}
                            placeholder="Navy jacket, shorten the sleeves an inch and a half, taper the trouser waist"
                        />
                    </Field>

                    <Field label="Notes">
                        <input
                            type="text"
                            value={formData.remark}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    remark: e.target.value,
                                })
                            }
                            className={inputBase}
                            placeholder="Keep the original buttons"
                        />
                    </Field>

                    <div className="grid grid-cols-1 gap-x-5 gap-y-[22px] sm:grid-cols-2">
                        <Field label="Started">
                            <HouseDatePicker
                                id="altering-start"
                                ariaLabel="Started"
                                variant="control"
                                value={formData.start_date}
                                onChange={(v) =>
                                    setFormData({ ...formData, start_date: v })
                                }
                                placeholder="Select date"
                            />
                        </Field>
                        <Field label="Pickup">
                            <HouseDatePicker
                                id="altering-ready"
                                ariaLabel="Pickup"
                                variant="control"
                                value={formData.ready_at}
                                onChange={(v) =>
                                    setFormData({ ...formData, ready_at: v })
                                }
                                placeholder="Select date"
                            />
                        </Field>
                    </div>

                    {formError && (
                        <p className="border-l-2 border-l-destructive bg-secondary px-4 py-3 text-[12px] text-foreground">
                            {formError}
                        </p>
                    )}

                    <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
                        <button
                            type="button"
                            onClick={() => setIsAdding(false)}
                            className="h-[46px] border border-border px-6 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="inline-flex h-[46px] items-center gap-2 bg-primary px-8 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                        >
                            {createMutation.isPending ? (
                                <RefreshCw size={12} className="animate-spin" />
                            ) : (
                                <Check size={13} strokeWidth={1.8} />
                            )}
                            Create
                        </button>
                    </div>
                </form>
            </ModernModal>

            {/* ---- Edit ---- */}
            <ModernModal
                isOpen={!!editingRecord}
                onClose={() => setEditingRecord(null)}
                title={
                    editingRecord
                        ? `Edit ${editingRecord.customer_name}`
                        : 'Edit'
                }
                maxWidth="max-w-[620px]"
            >
                {editingRecord && (
                    <form
                        onSubmit={handleSaveEdit}
                        className="space-y-[26px] bg-card p-7 sm:p-8"
                    >
                        <div className="grid grid-cols-1 gap-x-5 gap-y-[22px] sm:grid-cols-2">
                            <Field label="Client">
                                <input
                                    type="text"
                                    value={editFormData.customer_name}
                                    onChange={(e) =>
                                        setEditFormData({
                                            ...editFormData,
                                            customer_name: e.target.value,
                                        })
                                    }
                                    className={inputBase}
                                />
                            </Field>
                            <Field label="Phone">
                                <input
                                    type="text"
                                    value={editFormData.mobile}
                                    onChange={(e) =>
                                        setEditFormData({
                                            ...editFormData,
                                            mobile: e.target.value,
                                        })
                                    }
                                    className={`${inputBase} tabular-nums`}
                                />
                            </Field>
                            <Field label="Order number">
                                <input
                                    type="text"
                                    value={editFormData.order_no}
                                    onChange={(e) =>
                                        setEditFormData({
                                            ...editFormData,
                                            order_no: e.target.value,
                                        })
                                    }
                                    className={`${inputBase} font-mono`}
                                />
                            </Field>
                            <Field label="Cost (USD)">
                                <input
                                    type="number"
                                    step="0.01"
                                    value={editFormData.altering_cost}
                                    onChange={(e) =>
                                        setEditFormData({
                                            ...editFormData,
                                            altering_cost: e.target.value,
                                        })
                                    }
                                    className={`${inputBase} tabular-nums`}
                                />
                            </Field>
                        </div>

                        <Field label="The work">
                            <textarea
                                rows={3}
                                value={editFormData.product}
                                onChange={(e) =>
                                    setEditFormData({
                                        ...editFormData,
                                        product: e.target.value,
                                    })
                                }
                                className={`${inputBase} resize-none leading-[1.6]`}
                            />
                        </Field>

                        <Field label="Notes">
                            <textarea
                                rows={2}
                                value={editFormData.remark}
                                onChange={(e) =>
                                    setEditFormData({
                                        ...editFormData,
                                        remark: e.target.value,
                                    })
                                }
                                className={`${inputBase} resize-none leading-[1.6]`}
                            />
                        </Field>

                        <div className="grid grid-cols-1 gap-x-5 gap-y-[22px] sm:grid-cols-3">
                            <Field label="Status">
                                <HouseSelect
                                    id="edit-status"
                                    ariaLabel="Status"
                                    variant="control"
                                    value={editFormData.status}
                                    onChange={(v) =>
                                        setEditFormData({
                                            ...editFormData,
                                            status: v,
                                        })
                                    }
                                    options={STATUS_OPTIONS}
                                    placeholder="Pick a status"
                                />
                            </Field>
                            <Field label="Started">
                                <HouseDatePicker
                                    id="edit-start"
                                    ariaLabel="Started"
                                    variant="control"
                                    value={editFormData.start_date}
                                    onChange={(v) =>
                                        setEditFormData({
                                            ...editFormData,
                                            start_date: v,
                                        })
                                    }
                                    placeholder="Select date"
                                />
                            </Field>
                            <Field label="Pickup">
                                <HouseDatePicker
                                    id="edit-ready"
                                    ariaLabel="Pickup"
                                    variant="control"
                                    value={editFormData.ready_at}
                                    onChange={(v) =>
                                        setEditFormData({
                                            ...editFormData,
                                            ready_at: v,
                                        })
                                    }
                                    placeholder="Select date"
                                />
                            </Field>
                        </div>

                        {formError && (
                            <p className="border-l-2 border-l-destructive bg-secondary px-4 py-3 text-[12px] text-foreground">
                                {formError}
                            </p>
                        )}

                        <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
                            <button
                                type="button"
                                onClick={() => setEditingRecord(null)}
                                className="h-[46px] border border-border px-6 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={updateMutation.isPending}
                                className="inline-flex h-[46px] items-center gap-2 bg-primary px-8 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                            >
                                {updateMutation.isPending ? (
                                    <RefreshCw
                                        size={12}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Check size={13} strokeWidth={1.8} />
                                )}
                                Save
                            </button>
                        </div>
                    </form>
                )}
            </ModernModal>

            {/* ---- Sheet sync ---- */}
            <ModernModal
                isOpen={showSyncModal}
                onClose={() => setShowSyncModal(false)}
                title="Sync from a Google Sheet"
                maxWidth="max-w-[520px]"
            >
                <div className="space-y-[26px] bg-card p-7">
                    <p className="text-[12.5px] leading-[1.7] text-muted-foreground">
                        Paste the published sheet URL. Rows are matched to the
                        alterations already here, so a second sync updates
                        rather than duplicates.
                    </p>

                    <Field label="Sheet URL">
                        <input
                            type="url"
                            value={syncUrl}
                            onChange={(e) => setSyncUrl(e.target.value)}
                            className={`${inputBase} text-[12px]`}
                            placeholder="https://docs.google.com/spreadsheets/d/..."
                        />
                    </Field>

                    <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
                        <button
                            type="button"
                            onClick={() => setShowSyncModal(false)}
                            className="h-[46px] border border-border px-6 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSync}
                            disabled={isSyncing || !syncUrl}
                            className="inline-flex h-[46px] items-center gap-2 bg-primary px-8 text-[10.5px] uppercase tracking-[0.16em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
                        >
                            {isSyncing ? (
                                <RefreshCw size={12} className="animate-spin" />
                            ) : (
                                <RefreshCw size={12} strokeWidth={1.6} />
                            )}
                            {isSyncing ? 'Syncing' : 'Start sync'}
                        </button>
                    </div>
                </div>
            </ModernModal>
        </div>
    );
}
