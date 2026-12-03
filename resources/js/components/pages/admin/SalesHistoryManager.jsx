import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
    AlertCircle,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Copy,
    Download,
    RefreshCw,
    Search,
    Undo2,
    X,
} from 'lucide-react';
import { downloadCSV, fetchAllPages } from '@/utils/csvExport';
import DatePicker from '../../ui/DatePicker';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { useAdmin } from './AdminContext';
import Notice from '../../common/Notice';

const MICRO =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';
const ICON_BTN =
    'inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40';

const todayString = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const money = (n) =>
    Number(n || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

const STATUS_TONE = (status) => {
    if (status === 'completed') return 'text-foreground';
    if (status === 'refunded') return 'text-destructive';
    if (status === 'void') return 'text-muted-foreground line-through';
    return 'text-muted-foreground';
};

const SalesHistoryManager = () => {
    const navigate = useNavigate();
    const { confirm } = useConfirm();
    const { activeOutlet, OUTLET_CONFIG } = useAdmin() || {};

    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [date, setDate] = useState(todayString);
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        total: 0,
        from: 0,
        to: 0,
    });
    const [stats, setStats] = useState({
        total_sales: 0,
        completed_count: 0,
        pending_refunded_count: 0,
    });
    const [exportError, setExportError] = useState('');
    const [loadError, setLoadError] = useState('');

    const outletName = OUTLET_CONFIG?.[activeOutlet]?.label ?? 'Attire Lounge';

    const fetchInvoices = async (pageOverride) => {
        setLoading(true);
        const targetPage = pageOverride !== undefined ? pageOverride : page;
        try {
            const response = await axios.get('/api/v1/admin/pos/invoices', {
                params: { search, page: targetPage, date: date || undefined },
            });
            setInvoices(response.data.data || []);
            setPagination({
                current_page: response.data.current_page || 1,
                last_page: response.data.last_page || 1,
                total: response.data.total || 0,
                from: response.data.from || 0,
                to: response.data.to || 0,
            });
        } catch (error) {
            console.error('Fetch invoices failed', error);
            // An empty table with no explanation reads as a quiet sales day.
            setLoadError(
                error.response?.data?.message ||
                    'The invoice list did not load. The figures below may be stale.'
            );
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async (selectedDate) => {
        try {
            const response = await axios.get(
                '/api/v1/admin/pos/summary/daily',
                {
                    params: { date: selectedDate || todayString() },
                }
            );
            setStats({
                total_sales: response.data.total_revenue || 0,
                completed_count: response.data.invoice_count || 0,
                pending_refunded_count:
                    response.data.pending_refunded_count || 0,
            });
        } catch (error) {
            console.error('Fetch stats failed', error);
            setLoadError(
                error.response?.data?.message ||
                    "The day's totals did not load. The list below is still live."
            );
        }
    };

    const handleSearch = () => {
        setPage(1);
        fetchInvoices(1);
    };

    const handleDateChange = (newDate) => {
        setDate(newDate);
        setPage(1);
    };

    const handleRefresh = () => {
        setPage(1);
        fetchInvoices(1);
        fetchStats(date);
    };

    const handleExport = async () => {
        setExportError('');
        try {
            const all = await fetchAllPages('/api/v1/admin/pos/invoices', {
                search: search || undefined,
                date: date || undefined,
            });
            const rows = [];
            rows.push(['ATTIRE LOUNGE — SALES HISTORY']);
            rows.push(['Exported', new Date().toLocaleString()]);
            if (date) rows.push(['Date Filter', date]);
            rows.push(['Total Transactions', all.length]);
            rows.push([]);
            rows.push([
                'Invoice #',
                'Date',
                'Time',
                'Customer',
                'Phone',
                'Items',
                'Total ($)',
                'Status',
            ]);
            all.forEach((inv) => {
                rows.push([
                    inv.invoice_number,
                    new Date(inv.created_at).toLocaleDateString(),
                    new Date(inv.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                    }),
                    inv.customer?.name || 'Walk-in',
                    inv.customer?.phone || '',
                    inv.items?.length || 0,
                    inv.grand_total ?? '',
                    inv.status,
                ]);
            });
            rows.push([]);
            rows.push([
                'TOTAL',
                '',
                '',
                '',
                '',
                '',
                all
                    .reduce(
                        (sum, i) => sum + (parseFloat(i.grand_total) || 0),
                        0
                    )
                    .toFixed(2),
                '',
            ]);
            downloadCSV(rows, `sales-history-${date || todayString()}.csv`);
        } catch (err) {
            console.error('Export failed', err);
            setExportError('Export failed — try again');
        }
    };

    const handleVoid = async (inv) => {
        const ok = await confirm({
            title: `Void ${inv.invoice_number}?`,
            message:
                'Stock is returned to inventory and the invoice leaves the record.',
            confirmLabel: 'Void invoice',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        try {
            await axios.post(`/api/v1/admin/pos/invoices/${inv.id}/void`, {
                reason: 'Voided from admin',
            });
            handleRefresh();
        } catch (err) {
            setExportError(
                err.response?.data?.message || 'Could not void that invoice'
            );
        }
    };

    useEffect(() => {
        fetchInvoices();
        fetchStats(date);
    }, [page, date]);

    const figures = [
        {
            label: date ? 'Sales on this date' : 'Sales',
            value: `$${money(stats.total_sales)}`,
        },
        { label: 'Invoices', value: String(stats.completed_count || 0) },
        {
            label: 'Pending / refunded',
            value: String(stats.pending_refunded_count || 0),
            tone:
                Number(stats.pending_refunded_count) > 0
                    ? 'text-destructive'
                    : 'text-foreground',
        },
    ];

    return (
        <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
            <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        {outletName} · Operations
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Sales history
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {date
                            ? new Date(`${date}T00:00:00`).toLocaleDateString(
                                  'en-GB',
                                  {
                                      weekday: 'long',
                                      day: 'numeric',
                                      month: 'long',
                                      year: 'numeric',
                                  }
                              )
                            : 'All dates'}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {exportError && (
                        <span className="text-[11px] text-destructive">
                            {exportError}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={handleExport}
                        className="inline-flex h-9 items-center gap-2 bg-primary px-4 text-[12.5px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
                    >
                        <Download size={13} strokeWidth={1.5} /> Export
                    </button>
                </div>
            </header>

            <div className="mt-4 space-y-4">
                {/* figures, one strip */}
                <section className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-3">
                    {figures.map((f) => (
                        <div key={f.label} className="bg-card px-4 py-4">
                            <p className={MICRO}>{f.label}</p>
                            <p
                                className={`mt-2 text-[20px] leading-none tabular-nums ${f.tone || 'text-foreground'}`}
                            >
                                {f.value}
                            </p>
                        </div>
                    ))}
                </section>

                {/* filters */}
                <section className="flex flex-col gap-2 border border-border bg-card p-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search
                            size={13}
                            strokeWidth={1.5}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === 'Enter' && handleSearch()
                            }
                            placeholder="Invoice, customer or phone"
                            className="h-9 w-full border-0 bg-transparent pl-9 pr-3 text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="w-[168px]">
                            <DatePicker
                                value={date}
                                onChange={(e) =>
                                    handleDateChange(e.target.value)
                                }
                                placeholder="All dates"
                                showChevron={false}
                            />
                        </div>
                        {date && (
                            <button
                                type="button"
                                onClick={() => handleDateChange('')}
                                title="Clear date"
                                className={ICON_BTN}
                            >
                                <X size={13} strokeWidth={1.5} />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleRefresh}
                            title="Refresh"
                            className={ICON_BTN}
                        >
                            <RefreshCw
                                size={13}
                                strokeWidth={1.5}
                                className={loading ? 'animate-spin' : ''}
                            />
                        </button>
                    </div>
                </section>

                {/* the ledger */}
                <section className="border border-border bg-card">
                    {loadError && (
                        <Notice
                            tone="error"
                            className="m-3"
                            onRetry={() => {
                                setLoadError('');
                                fetchInvoices();
                                fetchStats(date);
                            }}
                            retryLabel="Reload"
                        >
                            {loadError}
                        </Notice>
                    )}

                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-border">
                                    {[
                                        'Invoice',
                                        'Customer',
                                        'Date',
                                        'Items',
                                        'Total',
                                        'Status',
                                    ].map((h) => (
                                        <th
                                            key={h}
                                            className={`${MICRO} px-4 py-2.5 text-left font-medium whitespace-nowrap`}
                                        >
                                            {h}
                                        </th>
                                    ))}
                                    <th
                                        className={`${MICRO} px-4 py-2.5 text-right font-medium`}
                                    >
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr
                                            key={i}
                                            className="border-b border-border last:border-0"
                                        >
                                            <td
                                                colSpan={7}
                                                className="px-4 py-3"
                                            >
                                                <div className="h-3 w-full animate-pulse bg-secondary" />
                                            </td>
                                        </tr>
                                    ))
                                ) : invoices.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-16 text-center text-[12px] text-muted-foreground"
                                        >
                                            No transactions
                                            {date ? ' for this date' : ''}
                                        </td>
                                    </tr>
                                ) : (
                                    invoices.map((inv) => {
                                        const created = new Date(
                                            inv.created_at
                                        );
                                        const dead = [
                                            'void',
                                            'refunded',
                                        ].includes(inv.status);
                                        return (
                                            <tr
                                                key={inv.id}
                                                className="border-b border-border last:border-0"
                                            >
                                                <td className="px-4 py-3 text-[12px] tabular-nums text-foreground">
                                                    {inv.invoice_number}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[12.5px] text-foreground">
                                                        {inv.customer?.name ||
                                                            'Walk-in'}
                                                    </p>
                                                    {inv.customer?.phone && (
                                                        <p className="text-[11px] tabular-nums text-muted-foreground">
                                                            {inv.customer.phone}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-[12px] tabular-nums text-muted-foreground">
                                                    {created.toLocaleDateString(
                                                        'en-GB',
                                                        {
                                                            day: '2-digit',
                                                            month: 'short',
                                                        }
                                                    )}
                                                    <span className="ml-2 text-foreground">
                                                        {created.toLocaleTimeString(
                                                            [],
                                                            {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            }
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-[12px] tabular-nums text-muted-foreground">
                                                    {inv.items?.length || 0}
                                                </td>
                                                <td className="px-4 py-3 text-[12.5px] tabular-nums text-foreground">
                                                    ${money(inv.grand_total)}
                                                </td>
                                                <td
                                                    className={`px-4 py-3 text-[12px] capitalize ${STATUS_TONE(inv.status)}`}
                                                >
                                                    {inv.status}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            title="Clone into POS"
                                                            onClick={() =>
                                                                navigate(
                                                                    `/admin/pos?action=clone&invoice=${inv.id}`
                                                                )
                                                            }
                                                            className={ICON_BTN}
                                                        >
                                                            <Copy
                                                                size={13}
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                            />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            title="Refund in POS"
                                                            onClick={() =>
                                                                navigate(
                                                                    `/admin/pos?action=refund&invoice=${inv.id}`
                                                                )
                                                            }
                                                            className={ICON_BTN}
                                                        >
                                                            <Undo2
                                                                size={13}
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                            />
                                                        </button>
                                                        {!dead && (
                                                            <button
                                                                type="button"
                                                                title="Void invoice"
                                                                onClick={() =>
                                                                    handleVoid(
                                                                        inv
                                                                    )
                                                                }
                                                                className={`${ICON_BTN} hover:border-destructive/40 hover:text-destructive`}
                                                            >
                                                                <X
                                                                    size={13}
                                                                    strokeWidth={
                                                                        1.5
                                                                    }
                                                                />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
                        <p className="text-[11px] tabular-nums text-muted-foreground">
                            {pagination.total
                                ? `${pagination.from}–${pagination.to} of ${pagination.total}`
                                : 'Nothing to show'}
                        </p>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={pagination.current_page <= 1}
                                onClick={() =>
                                    setPage((prev) => Math.max(1, prev - 1))
                                }
                                className={ICON_BTN}
                                title="Previous page"
                            >
                                <ChevronLeft size={14} strokeWidth={1.5} />
                            </button>
                            <span className="px-1 text-[11px] tabular-nums text-muted-foreground">
                                {pagination.current_page} /{' '}
                                {pagination.last_page}
                            </span>
                            <button
                                type="button"
                                disabled={
                                    pagination.current_page >=
                                    pagination.last_page
                                }
                                onClick={() =>
                                    setPage((prev) =>
                                        Math.min(pagination.last_page, prev + 1)
                                    )
                                }
                                className={ICON_BTN}
                                title="Next page"
                            >
                                <ChevronRight size={14} strokeWidth={1.5} />
                            </button>
                        </div>
                    </footer>
                </section>
            </div>
        </div>
    );
};

export default SalesHistoryManager;
