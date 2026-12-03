import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
    Search,
    X,
    ChevronRight,
    RefreshCcw,
    Undo2,
    Send,
    Check,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useAdmin } from './AdminContext';
import { useNavigate } from 'react-router-dom';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const GHOST =
    'inline-flex h-10 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';

const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'Week' },
    { id: 'month', label: 'Month' },
];

const STATUS_DOT = {
    completed: 'bg-foreground',
    pending: 'bg-primary',
    refunded: 'bg-destructive',
};

const money = (v) => Number(parseFloat(v || 0)).toFixed(2);

const formatDate = (dateStr) => {
    if (!dateStr) return 'No date';
    return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
};

const formatTime = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    });
};

const OrderManager = () => {
    const { activeOutlet, OUTLET_CONFIG } = useAdmin();
    const navigate = useNavigate();
    const outletData = OUTLET_CONFIG?.[activeOutlet] || { label: 'Nile' };

    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const [expandedId, setExpandedId] = useState(null);
    const [notifyingId, setNotifyingId] = useState(null);
    const [notice, setNotice] = useState(null);
    const [noticeIsError, setNoticeIsError] = useState(false);
    const [refreshedAt, setRefreshedAt] = useState(null);
    const firstLoad = useRef(true);

    const flash = useCallback((message, isError = false) => {
        setNotice(message);
        setNoticeIsError(isError);
        setTimeout(() => {
            setNotice((current) => (current === message ? null : current));
            setNoticeIsError(false);
        }, 3400);
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => setSearchQuery(search.trim()), 300);
        return () => clearTimeout(timer);
    }, [search]);

    const fetchOrders = useCallback(async () => {
        setLoading(true);
        try {
            const params = { order_source: 'woocommerce', per_page: 100 };
            if (searchQuery) params.search = searchQuery;

            const now = new Date();
            if (filter === 'today') {
                params.date = now.toISOString().split('T')[0];
            } else if (filter === 'week') {
                const weekAgo = new Date(
                    now.getTime() - 7 * 24 * 60 * 60 * 1000
                );
                params.from_date = weekAgo.toISOString().split('T')[0];
            } else if (filter === 'month') {
                const monthAgo = new Date(
                    now.getTime() - 30 * 24 * 60 * 60 * 1000
                );
                params.from_date = monthAgo.toISOString().split('T')[0];
            }

            const response = await axios.get('/api/v1/admin/pos/invoices', {
                params,
            });
            setInvoices(response.data.data || []);
            setRefreshedAt(new Date());
        } catch (err) {
            console.error('Failed to fetch orders:', err);
            if (!firstLoad.current) flash('Could not load the orders.', true);
            firstLoad.current = false;
        } finally {
            setLoading(false);
            firstLoad.current = false;
        }
    }, [filter, searchQuery, flash]);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    const handleNotifyTelegram = async (invoiceId) => {
        setNotifyingId(invoiceId);
        try {
            const response = await axios.post(
                `/api/v1/admin/pos/invoices/${invoiceId}/notify-telegram`
            );
            if (response.data?.success) {
                flash('Notification sent to the Telegram group.');
            } else {
                flash(
                    response.data?.error || 'The notification was refused.',
                    true
                );
            }
        } catch (err) {
            flash(
                err.response?.data?.error || 'Could not reach Telegram.',
                true
            );
        } finally {
            setNotifyingId(null);
        }
    };

    const totalRevenue = invoices.reduce(
        (sum, inv) => sum + parseFloat(inv.grand_total || 0),
        0
    );
    const todayOrders = invoices.filter((inv) => {
        if (!inv.date) return false;
        return new Date(inv.date).toDateString() === new Date().toDateString();
    }).length;

    const figures = [
        { label: 'Orders', value: invoices.length },
        { label: 'Today', value: todayOrders },
        { label: 'Value', value: `$${totalRevenue.toFixed(2)}` },
    ];

    return (
        <div className="mx-auto mt-4 max-w-[1240px] px-4 pb-16 font-sans text-foreground sm:px-6">
            <header className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        {outletData.label} · Web orders
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Orders
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {invoices.length} WooCommerce order
                        {invoices.length === 1 ? '' : 's'}
                        {refreshedAt
                            ? ` · read at ${refreshedAt.toLocaleTimeString(
                                  'en-US',
                                  {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                      hour12: false,
                                  }
                              )}`
                            : ''}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={fetchOrders}
                        className={GHOST}
                    >
                        <RefreshCcw
                            size={13}
                            strokeWidth={1.6}
                            className={loading ? 'animate-spin' : ''}
                        />
                        Refresh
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

                <section className="grid grid-cols-3 gap-px border border-border bg-border">
                    {figures.map((f) => (
                        <div key={f.label} className="bg-card px-4 py-3.5">
                            <p className={MICRO}>{f.label}</p>
                            <p className="mt-1.5 text-[18px] leading-none tabular-nums text-foreground">
                                {f.value}
                            </p>
                        </div>
                    ))}
                </section>

                <section className="flex flex-col gap-2 border border-border bg-card p-2 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative flex-1">
                        <Search
                            size={13}
                            strokeWidth={1.6}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            placeholder="Order number or customer name"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-[46px] w-full border border-border bg-secondary pl-9 pr-8 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                                <X size={13} strokeWidth={1.6} />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-px border border-border bg-border">
                        {FILTERS.map((f) => {
                            const active = filter === f.id;
                            return (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => {
                                        setFilter(f.id);
                                        setExpandedId(null);
                                    }}
                                    aria-pressed={active}
                                    className={`h-[44px] px-3.5 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                        active
                                            ? 'bg-secondary text-foreground'
                                            : 'bg-card text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {f.label}
                                </button>
                            );
                        })}
                    </div>
                </section>

                {loading ? (
                    <div className="flex justify-center border border-border bg-card py-24">
                        <LumaSpin size="lg" />
                    </div>
                ) : invoices.length === 0 ? (
                    <div className="border border-border bg-card px-6 py-16 text-center">
                        <p className="text-[13px] text-foreground">
                            No orders yet
                        </p>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                            {searchQuery
                                ? 'Nothing matches that search.'
                                : 'WooCommerce orders land here when a customer checks out.'}
                        </p>
                    </div>
                ) : (
                    <div className="border border-border bg-card">
                        {invoices.map((invoice) => {
                            const open = expandedId === invoice.id;
                            const status = invoice.status || 'pending';
                            return (
                                <div
                                    key={invoice.id}
                                    className="border-b border-border last:border-0"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setExpandedId(
                                                open ? null : invoice.id
                                            )
                                        }
                                        aria-expanded={open}
                                        className={`flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors duration-150 ${
                                            open
                                                ? 'bg-secondary'
                                                : 'hover:bg-secondary/50'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-[13px] text-foreground">
                                                <span className="font-mono text-[11.5px] text-muted-foreground">
                                                    #
                                                </span>
                                                {invoice.wc_order_id ||
                                                    invoice.invoice_number}
                                                {invoice.customer?.name && (
                                                    <span className="text-muted-foreground">
                                                        {' '}
                                                        ·{' '}
                                                        {invoice.customer.name}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="mt-0.5 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                                                {formatDate(invoice.date)}
                                                {invoice.created_at
                                                    ? ` · ${formatTime(invoice.created_at)}`
                                                    : ''}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-4">
                                            {parseFloat(
                                                invoice.items_discount || 0
                                            ) > 0 && (
                                                <span className="hidden text-[11px] tabular-nums text-muted-foreground sm:inline">
                                                    −$
                                                    {money(
                                                        invoice.items_discount
                                                    )}
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1.5">
                                                <span
                                                    className={`h-1.5 w-1.5 ${
                                                        STATUS_DOT[status] ||
                                                        'bg-muted-foreground'
                                                    }`}
                                                />
                                                <span className={MICRO}>
                                                    {status}
                                                </span>
                                            </span>
                                            <span className="w-[76px] text-right text-[13px] tabular-nums text-foreground">
                                                ${money(invoice.grand_total)}
                                            </span>
                                            <ChevronRight
                                                size={13}
                                                strokeWidth={1.6}
                                                className={`text-muted-foreground transition-transform duration-150 ${
                                                    open ? 'rotate-90' : ''
                                                }`}
                                            />
                                        </div>
                                    </button>

                                    {open && (
                                        <div className="space-y-5 border-t border-border bg-card px-4 py-5 sm:px-5">
                                            {invoice.customer && (
                                                <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-3">
                                                    <div className="bg-card px-4 py-3">
                                                        <p className={MICRO}>
                                                            Customer
                                                        </p>
                                                        <p className="mt-1 truncate text-[12.5px] text-foreground">
                                                            {
                                                                invoice.customer
                                                                    .name
                                                            }
                                                        </p>
                                                    </div>
                                                    <div className="bg-card px-4 py-3">
                                                        <p className={MICRO}>
                                                            Email
                                                        </p>
                                                        <p className="mt-1 truncate text-[12px] text-muted-foreground">
                                                            {invoice.customer
                                                                .email || '—'}
                                                        </p>
                                                    </div>
                                                    <div className="bg-card px-4 py-3">
                                                        <p className={MICRO}>
                                                            Phone
                                                        </p>
                                                        <p className="mt-1 truncate font-mono text-[12px] text-muted-foreground">
                                                            {invoice.customer
                                                                .phone || '—'}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {invoice.items &&
                                                invoice.items.length > 0 && (
                                                    <div className="border border-border">
                                                        <div className="flex items-baseline justify-between border-b border-border px-4 py-2.5">
                                                            <h3
                                                                className={
                                                                    MICRO
                                                                }
                                                            >
                                                                Items ·{' '}
                                                                {
                                                                    invoice
                                                                        .items
                                                                        .length
                                                                }
                                                            </h3>
                                                            <span
                                                                className={
                                                                    MICRO
                                                                }
                                                            >
                                                                {invoice.currency ||
                                                                    'USD'}
                                                            </span>
                                                        </div>
                                                        <table className="w-full border-collapse text-left">
                                                            <thead>
                                                                <tr className="border-b border-border">
                                                                    <th
                                                                        className={`px-4 py-2 ${MICRO}`}
                                                                    >
                                                                        Product
                                                                    </th>
                                                                    <th
                                                                        className={`hidden px-4 py-2 sm:table-cell ${MICRO}`}
                                                                    >
                                                                        SKU
                                                                    </th>
                                                                    <th
                                                                        className={`px-4 py-2 text-right ${MICRO}`}
                                                                    >
                                                                        Qty
                                                                    </th>
                                                                    <th
                                                                        className={`hidden px-4 py-2 text-right sm:table-cell ${MICRO}`}
                                                                    >
                                                                        Unit
                                                                    </th>
                                                                    <th
                                                                        className={`px-4 py-2 text-right ${MICRO}`}
                                                                    >
                                                                        Total
                                                                    </th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {invoice.items.map(
                                                                    (
                                                                        item,
                                                                        idx
                                                                    ) => (
                                                                        <tr
                                                                            key={
                                                                                idx
                                                                            }
                                                                            className="border-b border-border last:border-0"
                                                                        >
                                                                            <td className="px-4 py-2.5">
                                                                                <p className="text-[12.5px] text-foreground">
                                                                                    {
                                                                                        item.product_name
                                                                                    }
                                                                                </p>
                                                                                {item.product_variant && (
                                                                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                                                        {
                                                                                            item.product_variant
                                                                                        }
                                                                                    </p>
                                                                                )}
                                                                            </td>
                                                                            <td className="hidden px-4 py-2.5 font-mono text-[10.5px] text-muted-foreground sm:table-cell">
                                                                                {item.product_sku ||
                                                                                    '—'}
                                                                            </td>
                                                                            <td className="px-4 py-2.5 text-right text-[12px] tabular-nums text-foreground">
                                                                                {
                                                                                    item.quantity
                                                                                }
                                                                            </td>
                                                                            <td className="hidden px-4 py-2.5 text-right text-[12px] tabular-nums text-muted-foreground sm:table-cell">
                                                                                $
                                                                                {money(
                                                                                    item.unit_price
                                                                                )}
                                                                            </td>
                                                                            <td className="px-4 py-2.5 text-right text-[12px] tabular-nums text-foreground">
                                                                                $
                                                                                {money(
                                                                                    item.line_total
                                                                                )}
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                            </tbody>
                                                        </table>
                                                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
                                                            <div className="flex flex-wrap items-center gap-4 text-[11.5px] tabular-nums text-muted-foreground">
                                                                <span>
                                                                    Subtotal $
                                                                    {money(
                                                                        invoice.subtotal
                                                                    )}
                                                                </span>
                                                                {parseFloat(
                                                                    invoice.items_discount ||
                                                                        0
                                                                ) > 0 && (
                                                                    <span>
                                                                        Discount
                                                                        −$
                                                                        {money(
                                                                            invoice.items_discount
                                                                        )}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-[13px] tabular-nums text-foreground">
                                                                Total $
                                                                {money(
                                                                    invoice.grand_total
                                                                )}{' '}
                                                                {invoice.currency ||
                                                                    'USD'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}

                                            {invoice.notes && (
                                                <div>
                                                    <p className={MICRO}>
                                                        Notes
                                                    </p>
                                                    <p className="mt-1 whitespace-pre-line text-[12px] leading-[1.7] text-muted-foreground">
                                                        {invoice.notes}
                                                    </p>
                                                </div>
                                            )}

                                            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        navigate(
                                                            `/admin/pos?action=refund&invoice=${invoice.id}`
                                                        )
                                                    }
                                                    className="inline-flex h-9 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive"
                                                >
                                                    <Undo2
                                                        size={12}
                                                        strokeWidth={1.6}
                                                    />
                                                    Refund
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleNotifyTelegram(
                                                            invoice.id
                                                        )
                                                    }
                                                    disabled={
                                                        notifyingId ===
                                                        invoice.id
                                                    }
                                                    className="inline-flex h-9 items-center gap-2 bg-primary px-4 text-[11px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
                                                >
                                                    {notifyingId ===
                                                    invoice.id ? (
                                                        <RefreshCcw
                                                            size={12}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <Send
                                                            size={12}
                                                            strokeWidth={1.6}
                                                        />
                                                    )}
                                                    {notifyingId === invoice.id
                                                        ? 'Sending'
                                                        : 'Notify Telegram'}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {!loading && invoices.length > 0 && (
                    <p className="text-[11px] tabular-nums text-muted-foreground">
                        Showing {invoices.length} order
                        {invoices.length === 1 ? '' : 's'} · the latest hundred
                        for this outlet
                    </p>
                )}
            </div>
        </div>
    );
};

export default OrderManager;
