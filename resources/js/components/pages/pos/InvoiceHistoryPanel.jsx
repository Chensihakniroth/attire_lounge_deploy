import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { printReceipt } from './ThermalReceipt';
import Notice from '../../common/Notice';
import { X, Search, RefreshCcw, Undo2, Copy, Printer } from 'lucide-react';
import { usePOS } from './POSContext';
import axios from 'axios';
import DatePicker from '@/components/ui/DatePicker';
import { useAdmin } from '../admin/AdminContext';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const MONEY = (value) =>
    `$${Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const InvoiceHistoryPanel = ({ onClose }) => {
    const { loadInvoiceIntoCart, cloneInvoiceIntoCart } = usePOS();
    const { activeOutlet, OUTLET_CONFIG } = useAdmin();
    const outletData = OUTLET_CONFIG?.[activeOutlet] || {
        label: 'Attire Lounge',
    };
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [search, setSearch] = useState('');
    const [loadError, setLoadError] = useState(null);

    const fetchHistory = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const response = await axios.get('/api/v1/admin/pos/invoices', {
                params: { date, search },
            });
            setInvoices(response.data.data);
        } catch (err) {
            console.error('Failed to fetch invoice history');
            // An empty list here reads as "no sales today", which is a very
            // different thing from "the history did not load".
            setLoadError(
                err.response?.data?.message ||
                    'The invoice history did not load for this date.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleSelectInvoice = async (invoice) => {
        setLoading(true);
        try {
            const response = await axios.get(
                `/api/v1/admin/pos/invoices/${invoice.id}`
            );
            const invoiceData = response.data;

            if (!invoiceData) {
                throw new Error('Invoice data is empty');
            }

            loadInvoiceIntoCart(invoiceData);
            onClose();
        } catch (err) {
            console.error('Failed to fetch invoice details:', err);
            setLoadError('That invoice could not be opened. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleRefundInCart = async (invoice) => {
        setLoading(true);
        try {
            const response = await axios.get(
                `/api/v1/admin/pos/invoices/${invoice.id}`
            );
            const invoiceData = response.data;
            if (!invoiceData) throw new Error('Invoice data is empty');
            loadInvoiceIntoCart(invoiceData);
            onClose();
        } catch (err) {
            console.error('Failed to fetch invoice for refund:', err);
            setLoadError('That refund could not be started. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleCloneInvoice = async (invoice) => {
        setLoading(true);
        try {
            const response = await axios.get(
                `/api/v1/admin/pos/invoices/${invoice.id}`
            );
            const invoiceData = response.data;

            if (!invoiceData) {
                throw new Error('Invoice data is empty');
            }

            cloneInvoiceIntoCart(invoiceData);
            onClose();
        } catch (err) {
            console.error('Failed to fetch invoice details:', err);
            setLoadError('That invoice could not be cloned. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleReprintReceipt = async (invoice) => {
        try {
            const response = await axios.get(
                `/api/v1/admin/pos/invoices/${invoice.id}`
            );
            const invoiceData = response.data;
            if (!invoiceData) throw new Error('Invoice data is empty');
            printReceipt(invoiceData, activeOutlet, false, null, setLoadError);
        } catch (err) {
            console.error('Failed to fetch invoice for reprint:', err);
            setLoadError('That receipt could not be reprinted. Try again.');
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [date]);

    if (typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed inset-0 z-[99999] pointer-events-none">
            {/* Backdrop Layer */}
            <div
                onClick={onClose}
                className="animate-scrim-in pointer-events-auto absolute inset-0 bg-foreground/25"
            />

            {/* Sidebar Panel */}
            <div className="animate-sheet-in pointer-events-auto absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-border bg-background font-sans">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-border px-4 py-3.5">
                    <div>
                        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7a5c40] dark:text-[#b18a62]">
                            Till
                        </p>
                        <h2 className="mt-1.5 font-serif text-[22px] leading-none text-foreground">
                            Sales history
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close history"
                        className="grid h-8 w-8 place-items-center border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:text-foreground"
                    >
                        <X size={15} strokeWidth={1.8} />
                    </button>
                </div>

                {/* Filters Area */}
                <div className="space-y-2.5 border-b border-border px-4 py-3">
                    <DatePicker
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        placeholder="Filter by date"
                        inputClassName="bg-card border border-border text-foreground"
                    />

                    <div className="relative">
                        <Search
                            size={13}
                            strokeWidth={1.8}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            placeholder="Invoice number or customer"
                            className="h-9 w-full border border-border bg-card pl-9 pr-3 text-[11.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/60 focus:border-foreground/30"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === 'Enter' && fetchHistory()
                            }
                        />
                    </div>
                </div>

                {/* List Content */}
                <div className="attire-scrollbar flex-1 overflow-y-auto">
                    {loadError && (
                        <Notice
                            tone="error"
                            className="m-3"
                            onRetry={() => {
                                setLoadError(null);
                                fetchHistory();
                            }}
                            retryLabel="Reload"
                        >
                            {loadError}
                        </Notice>
                    )}

                    {loading ? (
                        <div className="flex h-full items-center justify-center">
                            <RefreshCcw
                                size={15}
                                className="animate-spin text-muted-foreground"
                            />
                        </div>
                    ) : invoices.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                            <img
                                src={outletData?.logo || '/images/logo.png'}
                                alt={outletData?.label || 'Attire Lounge'}
                                className="h-auto w-24 opacity-40"
                            />
                            <p className={`mt-5 ${MICRO}`}>No invoices</p>
                            <p className="mt-1.5 text-[12px] text-muted-foreground">
                                Nothing was rung up on this date.
                            </p>
                        </div>
                    ) : (
                        invoices.map((inv) => {
                            const refunded = inv.status === 'refunded';
                            return (
                                <div
                                    key={inv.id}
                                    className="border-b border-border px-4 py-3 transition-colors duration-150 hover:bg-secondary"
                                >
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span className="flex items-center gap-2">
                                            <span className="font-mono text-[12px] text-foreground">
                                                {inv.invoice_number}
                                            </span>
                                            <span
                                                className={`border px-1.5 py-px text-[9.5px] uppercase tracking-[0.12em] ${
                                                    refunded
                                                        ? 'border-destructive/40 text-destructive'
                                                        : 'border-border text-muted-foreground'
                                                }`}
                                            >
                                                {inv.status}
                                            </span>
                                        </span>
                                        <span className="font-mono text-[13px] tabular-nums text-foreground">
                                            {MONEY(inv.grand_total)}
                                        </span>
                                    </div>

                                    <div className="mt-1 flex items-baseline justify-between gap-3">
                                        <span className="truncate text-[11.5px] text-muted-foreground">
                                            {inv.customer?.name ||
                                                'Walk-in customer'}
                                        </span>
                                        <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                                            {new Date(
                                                inv.created_at
                                            ).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </span>
                                    </div>

                                    <div className="mt-2 flex items-center gap-2">
                                        <button
                                            onClick={() =>
                                                handleReprintReceipt(inv)
                                            }
                                            className="inline-flex h-7 items-center gap-1.5 border border-border px-2 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                        >
                                            <Printer
                                                size={10}
                                                strokeWidth={1.8}
                                            />
                                            Reprint
                                        </button>
                                        <button
                                            onClick={() =>
                                                handleCloneInvoice(inv)
                                            }
                                            className="inline-flex h-7 items-center gap-1.5 border border-border px-2 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                        >
                                            <Copy size={10} strokeWidth={1.8} />
                                            Clone
                                        </button>
                                        <button
                                            disabled={refunded}
                                            onClick={() =>
                                                handleRefundInCart(inv)
                                            }
                                            className={`inline-flex h-7 items-center gap-1.5 border px-2 text-[9.5px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                                refunded
                                                    ? 'cursor-not-allowed border-border text-muted-foreground/40'
                                                    : 'border-destructive/40 text-destructive hover:bg-secondary'
                                            }`}
                                        >
                                            <Undo2
                                                size={10}
                                                strokeWidth={1.8}
                                            />
                                            {refunded ? 'Refunded' : 'Refund'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default InvoiceHistoryPanel;
