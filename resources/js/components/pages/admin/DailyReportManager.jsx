import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
    AlertCircle,
    Banknote,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock,
    Copy,
    CreditCard,
    Download,
    QrCode,
    RefreshCw,
    Target,
    Trash2,
    Undo2,
    Wallet,
    X,
} from 'lucide-react';
import DatePicker from '../../ui/DatePicker';
import HouseSelect from '../../common/HouseSelect';
import { useConfirm } from '../../ui/confirm-dialog';
import { useAdmin } from './AdminContext';
import { useNavigate } from 'react-router-dom';

// ─── helpers ────────────────────────────────────────────────────────────────
const authHeaders = () => {
    const token =
        localStorage.getItem('admin_token') ||
        sessionStorage.getItem('admin_token');
    return { Authorization: `Bearer ${token}` };
};

const fmt = (n) =>
    `$${parseFloat(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtNum = (n) => parseFloat(n || 0).toLocaleString('en-US');

const MONTHS = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
];
const MONTH_NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

// ─── Timezone-safe local date helpers ─────────────────────────────────────────
export const toLocalDateStr = (d = new Date()) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

export const parseLocalDate = (dateStr) => {
    if (!dateStr) return new Date();
    const parts = String(dateStr).split('T')[0].split('-').map(Number);
    if (
        parts.length < 3 ||
        isNaN(parts[0]) ||
        isNaN(parts[1]) ||
        isNaN(parts[2])
    )
        return new Date();
    return new Date(parts[0], parts[1] - 1, parts[2]);
};

export const addDays = (dateStr, days) => {
    const d = parseLocalDate(dateStr);
    d.setDate(d.getDate() + days);
    return toLocalDateStr(d);
};

// ─── week helpers ────────────────────────────────────────────────────────────
const getWeekStart = (dateStr) => {
    const d = parseLocalDate(dateStr);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return toLocalDateStr(d);
};
const getWeekEnd = (dateStr) => {
    const start = parseLocalDate(getWeekStart(dateStr));
    start.setDate(start.getDate() + 6);
    return toLocalDateStr(start);
};
const formatWeekRange = (startStr) => {
    const start = parseLocalDate(startStr);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    if (
        start.getMonth() === end.getMonth() &&
        start.getFullYear() === end.getFullYear()
    ) {
        return `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()} - ${end.getDate()}, ${end.getFullYear()}`;
    }
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
};
const formatPeriodRange = (startStr, endStr) => {
    const start = parseLocalDate(startStr);
    const end = parseLocalDate(endStr);
    const yearOpts = { month: 'short', day: 'numeric', year: 'numeric' };
    if (
        start.getFullYear() === end.getFullYear() &&
        start.getMonth() === end.getMonth() &&
        start.getDate() === end.getDate()
    ) {
        return start.toLocaleDateString('en-US', yearOpts);
    }
    if (start.getFullYear() === end.getFullYear()) {
        return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', yearOpts)}`;
    }
    return `${start.toLocaleDateString('en-US', yearOpts)} - ${end.toLocaleDateString('en-US', yearOpts)}`;
};
const periodSpanDays = (startStr, endStr) =>
    Math.round((parseLocalDate(endStr) - parseLocalDate(startStr)) / 86400000) +
    1;

// ─── outlet-aware unit label ────────────────────────────────────────────────
const useUnitLabel = (outlet) => {
    if (outlet === 'kravat' || outlet === 'caffeine')
        return { sold: 'Cups Sold', unit: 'cups', shortUnit: 'cups' };
    if (outlet === 'attire_lounge')
        return { sold: 'Items Sold', unit: 'items', shortUnit: 'items' };
    return { sold: 'Pairs Sold', unit: 'pairs', shortUnit: 'pairs' }; // nile (default)
};

const PAY_ICONS = {
    cash: <Banknote size={13} />,
    card: <CreditCard size={13} />,
    credit: <CreditCard size={13} />,
    debit: <CreditCard size={13} />,
    khqr: <QrCode size={13} />,
    qr_code: <QrCode size={13} />,
    deposit: <Clock size={13} />,
    aba: <QrCode size={13} />,
    acleda: <QrCode size={13} />,
    true_money: <Wallet size={13} />,
    foodpanda: <Wallet size={13} />,
    grab: <Wallet size={13} />,
    wownow: <Wallet size={13} />,
    woocommerce: <Wallet size={13} />,
    wc: <Wallet size={13} />,
};

const getOutletName = (slug) => {
    if (slug === 'kravat') return 'Kravat';
    if (slug === 'caffeine') return 'Caffeine';
    if (slug === 'attire_lounge') return 'Attire Lounge';
    return 'Nile';
};

// ─── Fill missing days helpers ────────────────────────────────────────────────
const fillDays = (data, year, month) => {
    if (!year || !month) return data || [];
    const daysInMonth = new Date(year, month, 0).getDate();
    const lookup = {};
    (data || []).forEach((d) => {
        lookup[d.day] = d;
    });
    const filled = [];
    for (let day = 1; day <= daysInMonth; day++) {
        const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        filled.push(lookup[key] || { day: key, revenue: 0, invoices: 0 });
    }
    return filled;
};

const fillPeriodDays = (data, startStr, endStr) => {
    if (!startStr || !endStr) return data || [];
    const lookup = {};
    (data || []).forEach((d) => {
        lookup[d.day] = d;
    });
    const filled = [];
    const cur = new Date(startStr + 'T00:00:00');
    const end = new Date(endStr + 'T00:00:00');

    while (cur <= end) {
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const d = String(cur.getDate()).padStart(2, '0');
        const key = `${y}-${m}-${d}`;
        filled.push(lookup[key] || { day: key, revenue: 0, invoices: 0 });
        cur.setDate(cur.getDate() + 1);
    }
    return filled;
};

// ─── Export helpers ───────────────────────────────────────────────────────────
const downloadCSV = (rows, filename) => {
    const formatCell = (val) => {
        if (val === null || val === undefined) return '""';
        let str = String(val);
        str = str.replace(/"/g, '""');
        return `"${str}"`;
    };

    // Prepend UTF-8 BOM (\uFEFF) so Excel properly decodes Unicode characters and currency formats
    const csvContent =
        '\uFEFF' + rows.map((r) => r.map(formatCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

const exportDailyCSV = (daily, selectedDate, outlet, endDate) => {
    const unitLabel = useUnitLabel(outlet);
    const outletName = getOutletName(outlet).toUpperCase();
    const isPeriod = !!endDate;
    const rangeLabel = isPeriod
        ? endDate === selectedDate
            ? selectedDate
            : `${selectedDate} to ${endDate}`
        : selectedDate;
    const rows = [];

    // Title
    rows.push([
        `${outletName} — ${isPeriod ? 'PERIOD SALES REPORT' : 'DAILY SALES REPORT'}`,
        rangeLabel,
    ]);
    rows.push(['Generated At', new Date().toLocaleString('en-US')]);
    rows.push([]);

    // Summary
    rows.push(['SUMMARY KEY PERFORMANCE INDICATORS']);
    rows.push(['Metric', 'Value']);
    if (isPeriod) rows.push(['Period Range', rangeLabel]);
    rows.push([
        'Total Revenue ($)',
        parseFloat(daily?.total_revenue || 0).toFixed(2),
    ]);
    rows.push([
        'Net Revenue ($)',
        parseFloat(daily?.net_revenue || 0).toFixed(2),
    ]);
    rows.push([
        'Total Refunds ($)',
        parseFloat(daily?.total_refunds || 0).toFixed(2),
    ]);
    rows.push([unitLabel.sold, daily?.total_items ?? 0]);
    rows.push(['Invoice Count', daily?.invoice_count ?? 0]);
    rows.push([
        'Avg Order Value ($)',
        parseFloat(daily?.avg_order_value || 0).toFixed(2),
    ]);
    rows.push([]);

    // Daily Breakdown (for period)
    if (isPeriod) {
        rows.push(['DAILY BREAKDOWN']);
        rows.push([
            'Date',
            'Day of Week',
            'Revenue ($)',
            'Invoices',
            'Avg / Order ($)',
        ]);
        const filled = fillPeriodDays(
            daily?.daily_breakdown ?? [],
            selectedDate,
            endDate || selectedDate
        );
        filled.forEach((d) => {
            const dateObj = new Date(d.day + 'T00:00:00');
            const weekday = dateObj.toLocaleDateString('en-US', {
                weekday: 'short',
            });
            const rev = parseFloat(d.revenue || 0);
            const invs = parseInt(d.invoices || 0);
            const avg = invs > 0 ? (rev / invs).toFixed(2) : '0.00';
            rows.push([d.day, weekday, rev.toFixed(2), invs, avg]);
        });
        rows.push([]);
    }

    // Category Breakdown
    if (daily?.category_breakdown && daily.category_breakdown.length > 0) {
        rows.push(['CATEGORY BREAKDOWN']);
        rows.push(['Category', 'Qty Sold', 'Revenue ($)']);
        daily.category_breakdown.forEach((c) => {
            rows.push([
                c.category || 'Uncategorized',
                c.total_qty || 0,
                parseFloat(c.total_revenue || 0).toFixed(2),
            ]);
        });
        rows.push([]);
    }

    // Top Sellers
    if (daily?.top_sellers && daily.top_sellers.length > 0) {
        rows.push(['TOP SELLING PRODUCTS']);
        rows.push([
            'Product Name',
            'Variant',
            'SKU',
            'Qty Sold',
            'Revenue ($)',
        ]);
        daily.top_sellers.forEach((p) => {
            rows.push([
                p.product_name || '',
                p.product_variant || '',
                p.product_sku || '',
                p.total_qty || 0,
                parseFloat(p.total_revenue || 0).toFixed(2),
            ]);
        });
        rows.push([]);
    }

    // Payment Breakdown
    if (daily?.payment_breakdown && daily.payment_breakdown.length > 0) {
        rows.push(['PAYMENT METHODS BREAKDOWN']);
        rows.push(['Payment Method', 'Total Amount ($)']);
        daily.payment_breakdown.forEach((p) => {
            rows.push([
                p.method.toUpperCase(),
                parseFloat(p.total || 0).toFixed(2),
            ]);
        });
        rows.push([]);
    }

    // Detailed Invoices / Transactions
    if (daily?.invoices && daily.invoices.length > 0) {
        rows.push(['TRANSACTION DETAILS']);
        rows.push([
            'Invoice #',
            'Date',
            'Time',
            'Customer',
            'Items Qty',
            'Grand Total ($)',
            'Payment Methods',
            'Status',
        ]);
        daily.invoices.forEach((inv) => {
            const dateStr =
                inv.date ||
                (inv.created_at ? inv.created_at.split('T')[0] : '');
            const timeStr = inv.created_at
                ? new Date(inv.created_at).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                  })
                : '';
            const customerName =
                inv.order_source === 'woocommerce' || inv.wc_order_id
                    ? 'Website'
                    : inv.customer
                      ? `${inv.customer.first_name || ''} ${inv.customer.last_name || ''}`.trim()
                      : 'Walk-in';
            const itemsQty =
                inv.items?.reduce((sum, it) => sum + (it.quantity || 0), 0) ||
                0;
            const payMethods =
                (inv.payments ?? [])
                    .map(
                        (p) =>
                            `${p.method.toUpperCase()} ($${parseFloat(p.amount || 0).toFixed(2)})`
                    )
                    .join('; ') ||
                (inv.order_source === 'woocommerce' || inv.wc_order_id
                    ? 'WC'
                    : 'N/A');
            rows.push([
                inv.invoice_number || `#${inv.id}`,
                dateStr,
                timeStr,
                customerName || 'Walk-in',
                itemsQty,
                parseFloat(inv.grand_total || 0).toFixed(2),
                payMethods,
                (inv.status || 'completed').toUpperCase(),
            ]);
        });
    }

    const slug = (outlet || 'store').replace(/_/g, '-');
    downloadCSV(
        rows,
        isPeriod
            ? `${slug}-period-report-${selectedDate}-to-${endDate || selectedDate}.csv`
            : `${slug}-daily-report-${selectedDate}.csv`
    );
};

const exportMonthlyCSV = (
    monthly,
    selectedYear,
    selectedMonth,
    outlet,
    targetRevenue,
    currentTarget
) => {
    const unitLabel = useUnitLabel(outlet);
    const outletName = getOutletName(outlet).toUpperCase();
    const monthName = MONTH_NAMES[selectedMonth - 1];
    const rows = [];

    // Title
    rows.push([
        `${outletName} — MONTHLY SALES REPORT`,
        `${monthName} ${selectedYear}`,
    ]);
    rows.push(['Generated At', new Date().toLocaleString('en-US')]);
    rows.push([]);

    // Summary
    rows.push(['SUMMARY KEY PERFORMANCE INDICATORS']);
    rows.push(['Metric', 'Value']);
    rows.push([
        'Total Revenue ($)',
        parseFloat(monthly?.total_revenue || 0).toFixed(2),
    ]);
    rows.push([
        'Net Revenue ($)',
        parseFloat(monthly?.net_revenue || 0).toFixed(2),
    ]);
    rows.push([
        'Total Refunds ($)',
        parseFloat(monthly?.total_refunds || 0).toFixed(2),
    ]);
    rows.push([unitLabel.sold, monthly?.total_items ?? 0]);
    rows.push([
        'Monthly Target ($)',
        targetRevenue > 0 ? parseFloat(targetRevenue).toFixed(2) : 'Not set',
    ]);
    if (targetRevenue > 0) {
        const achieved = parseFloat(monthly?.net_revenue ?? 0);
        const pct = Math.min((achieved / targetRevenue) * 100, 100);
        rows.push(['Target Achieved %', `${pct.toFixed(1)}%`]);
        rows.push([
            'Remaining to Target ($)',
            Math.max(targetRevenue - achieved, 0).toFixed(2),
        ]);
    }
    if (currentTarget?.notes) {
        rows.push(['Target Notes', currentTarget.notes]);
    }
    rows.push([]);

    // Daily Breakdown
    rows.push(['DAILY BREAKDOWN']);
    rows.push([
        'Date',
        'Day of Week',
        'Revenue ($)',
        'Invoices',
        'Avg / Order ($)',
    ]);
    const filled = fillDays(
        monthly?.daily_breakdown ?? [],
        selectedYear,
        selectedMonth
    );
    filled.forEach((d) => {
        const dateObj = new Date(d.day + 'T00:00:00');
        const weekday = dateObj.toLocaleDateString('en-US', {
            weekday: 'short',
        });
        const rev = parseFloat(d.revenue || 0);
        const invs = parseInt(d.invoices || 0);
        const avg = invs > 0 ? (rev / invs).toFixed(2) : '0.00';
        rows.push([d.day, weekday, rev.toFixed(2), invs, avg]);
    });
    rows.push([]);

    // Category Breakdown
    if (monthly?.category_breakdown && monthly.category_breakdown.length > 0) {
        rows.push(['CATEGORY BREAKDOWN']);
        rows.push(['Category', 'Qty Sold', 'Revenue ($)']);
        monthly.category_breakdown.forEach((c) => {
            rows.push([
                c.category || 'Uncategorized',
                c.total_qty || 0,
                parseFloat(c.total_revenue || 0).toFixed(2),
            ]);
        });
        rows.push([]);
    }

    // Top Sellers
    if (monthly?.top_sellers && monthly.top_sellers.length > 0) {
        rows.push(['TOP SELLING PRODUCTS']);
        rows.push([
            'Product Name',
            'Variant',
            'SKU',
            'Qty Sold',
            'Revenue ($)',
        ]);
        monthly.top_sellers.forEach((p) => {
            rows.push([
                p.product_name || '',
                p.product_variant || '',
                p.product_sku || '',
                p.total_qty || 0,
                parseFloat(p.total_revenue || 0).toFixed(2),
            ]);
        });
        rows.push([]);
    }

    // Payment Breakdown
    if (monthly?.payment_breakdown && monthly.payment_breakdown.length > 0) {
        rows.push(['PAYMENT METHODS BREAKDOWN']);
        rows.push(['Payment Method', 'Total Amount ($)']);
        monthly.payment_breakdown.forEach((p) => {
            rows.push([
                p.method.toUpperCase(),
                parseFloat(p.total || 0).toFixed(2),
            ]);
        });
        rows.push([]);
    }

    const slug = (outlet || 'store').replace(/_/g, '-');
    downloadCSV(
        rows,
        `${slug}-monthly-report-${selectedYear}-${String(selectedMonth).padStart(2, '0')}.csv`
    );
};

const exportWeeklyCSV = (weekly, weekStart, outlet) => {
    const unitLabel = useUnitLabel(outlet);
    const outletName = getOutletName(outlet).toUpperCase();
    const range = formatWeekRange(weekStart);
    const rows = [];

    // Title
    rows.push([`${outletName} — WEEKLY SALES REPORT`, range]);
    rows.push(['Generated At', new Date().toLocaleString('en-US')]);
    rows.push([]);

    // Summary
    rows.push(['SUMMARY KEY PERFORMANCE INDICATORS']);
    rows.push(['Metric', 'Value']);
    rows.push([
        'Week Period',
        `${getWeekStart(weekStart)} to ${getWeekEnd(weekStart)}`,
    ]);
    rows.push([
        'Total Revenue ($)',
        parseFloat(weekly?.total_revenue || 0).toFixed(2),
    ]);
    rows.push([
        'Net Revenue ($)',
        parseFloat(weekly?.net_revenue || 0).toFixed(2),
    ]);
    rows.push([
        'Total Refunds ($)',
        parseFloat(weekly?.total_refunds || 0).toFixed(2),
    ]);
    rows.push([unitLabel.sold, weekly?.total_items ?? 0]);
    rows.push(['Invoice Count', weekly?.invoice_count ?? 0]);
    rows.push([]);

    // Daily Breakdown
    rows.push(['DAILY BREAKDOWN']);
    rows.push([
        'Date',
        'Day of Week',
        'Revenue ($)',
        'Invoices',
        'Avg / Order ($)',
    ]);
    const filled = fillPeriodDays(
        weekly?.daily_breakdown ?? [],
        getWeekStart(weekStart),
        getWeekEnd(weekStart)
    );
    filled.forEach((d) => {
        const dateObj = new Date(d.day + 'T00:00:00');
        const weekday = dateObj.toLocaleDateString('en-US', {
            weekday: 'short',
        });
        const rev = parseFloat(d.revenue || 0);
        const invs = parseInt(d.invoices || 0);
        const avg = invs > 0 ? (rev / invs).toFixed(2) : '0.00';
        rows.push([d.day, weekday, rev.toFixed(2), invs, avg]);
    });
    rows.push([]);

    // Category Breakdown
    if (weekly?.category_breakdown && weekly.category_breakdown.length > 0) {
        rows.push(['CATEGORY BREAKDOWN']);
        rows.push(['Category', 'Qty Sold', 'Revenue ($)']);
        weekly.category_breakdown.forEach((c) => {
            rows.push([
                c.category || 'Uncategorized',
                c.total_qty || 0,
                parseFloat(c.total_revenue || 0).toFixed(2),
            ]);
        });
        rows.push([]);
    }

    // Top Sellers
    if (weekly?.top_sellers && weekly.top_sellers.length > 0) {
        rows.push(['TOP SELLING PRODUCTS']);
        rows.push([
            'Product Name',
            'Variant',
            'SKU',
            'Qty Sold',
            'Revenue ($)',
        ]);
        weekly.top_sellers.forEach((p) => {
            rows.push([
                p.product_name || '',
                p.product_variant || '',
                p.product_sku || '',
                p.total_qty || 0,
                parseFloat(p.total_revenue || 0).toFixed(2),
            ]);
        });
        rows.push([]);
    }

    // Detailed Invoices
    if (weekly?.invoices && weekly.invoices.length > 0) {
        rows.push(['TRANSACTION DETAILS']);
        rows.push([
            'Invoice #',
            'Date',
            'Time',
            'Customer',
            'Items Qty',
            'Grand Total ($)',
            'Payment Methods',
            'Status',
        ]);
        weekly.invoices.forEach((inv) => {
            const dateStr =
                inv.date ||
                (inv.created_at ? inv.created_at.split('T')[0] : '');
            const timeStr = inv.created_at
                ? new Date(inv.created_at).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                  })
                : '';
            const customerName =
                inv.order_source === 'woocommerce' || inv.wc_order_id
                    ? 'Website'
                    : inv.customer
                      ? `${inv.customer.first_name || ''} ${inv.customer.last_name || ''}`.trim()
                      : 'Walk-in';
            const itemsQty =
                inv.items?.reduce((sum, it) => sum + (it.quantity || 0), 0) ||
                0;
            const payMethods =
                (inv.payments ?? [])
                    .map(
                        (p) =>
                            `${p.method.toUpperCase()} ($${parseFloat(p.amount || 0).toFixed(2)})`
                    )
                    .join('; ') ||
                (inv.order_source === 'woocommerce' || inv.wc_order_id
                    ? 'WC'
                    : 'N/A');
            rows.push([
                inv.invoice_number || `#${inv.id}`,
                dateStr,
                timeStr,
                customerName || 'Walk-in',
                itemsQty,
                parseFloat(inv.grand_total || 0).toFixed(2),
                payMethods,
                (inv.status || 'completed').toUpperCase(),
            ]);
        });
    }

    const slug = (outlet || 'store').replace(/_/g, '-');
    downloadCSV(
        rows,
        `${slug}-weekly-report-${getWeekStart(weekStart)}-to-${getWeekEnd(weekStart)}.csv`
    );
};

// ─── house primitives ────────────────────────────────────────────────────────
// One accent (the ramp's primary), hairlines instead of cards, tabular figures,
// no radius, no shadow, no decorative motion. Every number on this screen is a
// figure an operator acts on; nothing here is ornament.
const MICRO = 'text-[10px] font-medium uppercase tracking-[0.16em]';
const QUIET = `${MICRO} text-muted-foreground`;
const BTN =
    'inline-flex items-center gap-2 border border-foreground/25 px-3 py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-foreground transition-colors hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40';
const ICON =
    'inline-flex h-9 w-9 shrink-0 items-center justify-center border border-border text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground';
const ROW_ACTION =
    'inline-flex h-7 w-7 items-center justify-center text-muted-foreground transition-colors hover:text-foreground';

const Panel = ({ title, meta, action, children, className = '' }) => (
    <section className={`border border-border bg-card ${className}`}>
        {(title || action) && (
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    {title && (
                        <h2 className="text-[12.5px] font-medium text-foreground">
                            {title}
                        </h2>
                    )}
                    {meta && <span className={QUIET}>{meta}</span>}
                </div>
                {action}
            </header>
        )}
        {children}
    </section>
);

const Metric = ({ label, value, sub, tone = 'text-foreground' }) => (
    <div className="bg-card px-4 py-4">
        <p className={QUIET}>{label}</p>
        <p className={`mt-2 text-[20px] leading-none tabular-nums ${tone}`}>
            {value}
        </p>
        {sub && (
            <p className="mt-2 text-[11.5px] leading-none text-muted-foreground">
                {sub}
            </p>
        )}
    </div>
);

const Meter = ({ pct }) => (
    <div className="h-[2px] w-full bg-border">
        <div
            className="h-full bg-primary"
            style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
        />
    </div>
);

const variantLabel = (variant) =>
    String(variant)
        .split(/[\\•·|]/)
        .map((part) => part.trim())
        .filter(Boolean)
        .join(' · ');

// The field, its inset and the date inside it are one box: the trigger owns the
// padding, so the text centres in the box you can actually see.
const FIELD_BOX =
    'flex h-9 min-w-0 shrink items-center gap-1.5 border border-border sm:gap-2';
// The wrapper is a flex box, not an inline span: an inline span around a block
// div makes the row centre the span's line box instead of the button, which is
// what put the date slightly high inside its field.
const DateField = ({
    value,
    onChange,
    minDate,
    placeholder,
    width = 'w-[100px] sm:w-[122px]',
}) => (
    <div className={`${width} flex min-w-0 items-center self-stretch`}>
        <DatePicker
            value={value}
            minDate={minDate}
            onChange={onChange}
            showIcon={false}
            showChevron={false}
            className="w-full self-stretch"
            inputClassName="h-full border-0 bg-transparent px-2.5 py-0 text-[12.5px] leading-none tabular-nums shadow-none hover:border-0 sm:px-4"
            placeholder={placeholder}
        />
    </div>
);

const Empty = ({ children }) => (
    <p className={`${QUIET} px-4 py-10 text-center`}>{children}</p>
);

const Th = ({ children, className = '' }) => (
    <th className={`${QUIET} px-4 py-2.5 text-left font-medium ${className}`}>
        {children}
    </th>
);

const Seg = ({ value, onChange, items }) => (
    <div className="flex border border-border">
        {items.map(([key, label]) => (
            <button
                key={key}
                type="button"
                onClick={() => onChange(key)}
                aria-pressed={value === key}
                className={`flex h-9 items-center px-3 text-[10px] font-medium uppercase tracking-[0.16em] transition-colors ${
                    value === key
                        ? 'bg-foreground text-background'
                        : 'text-muted-foreground hover:text-foreground'
                }`}
            >
                {label}
            </button>
        ))}
    </div>
);

// Daily bars: one hairline baseline, square fills, today solid, the rest at 40%.
const TrendBars = ({ data, height = 132 }) => {
    const points = data || [];
    if (!points.length) return <Empty>No sales in this period</Empty>;

    const max = Math.max(...points.map((d) => parseFloat(d.revenue || 0)), 0);
    const todayStr = toLocalDateStr();
    const dayOf = (d) => parseInt(String(d.day).slice(-2), 10);
    const showLabel = (d, i) =>
        points.length <= 14 ||
        i === 0 ||
        i === points.length - 1 ||
        dayOf(d) % 5 === 0;

    return (
        <div className="px-4 pb-3 pt-5">
            <div
                className="flex items-end gap-[3px] border-b border-border"
                style={{ height }}
            >
                {points.map((d, i) => {
                    const revenue = parseFloat(d.revenue || 0);
                    const pct =
                        max > 0 && revenue > 0
                            ? Math.max((revenue / max) * 100, 3)
                            : 0;
                    return (
                        <div
                            key={d.day || i}
                            className="group relative flex h-full flex-1 items-end"
                        >
                            <div
                                className={`w-full transition-colors ${
                                    d.day === todayStr
                                        ? 'bg-primary'
                                        : 'bg-primary/40 group-hover:bg-primary'
                                }`}
                                style={{ height: `${pct}%` }}
                            />
                            <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden -translate-x-1/2 whitespace-nowrap border border-border bg-card px-2 py-1 text-[10px] tabular-nums text-foreground group-hover:block">
                                {new Date(
                                    d.day + 'T00:00:00'
                                ).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                })}
                                {'  '}
                                {fmt(revenue)}
                                {d.invoices
                                    ? `  ${d.invoices} ${d.invoices === 1 ? 'order' : 'orders'}`
                                    : ''}
                            </span>
                        </div>
                    );
                })}
            </div>
            <div className="mt-2 flex gap-[3px]">
                {points.map((d, i) => (
                    <span
                        key={`axis-${d.day || i}`}
                        className="flex-1 text-center text-[9px] tabular-nums text-muted-foreground"
                    >
                        {showLabel(d, i) ? dayOf(d) : ''}
                    </span>
                ))}
            </div>
        </div>
    );
};

const StatStrip = ({ items }) => (
    <div className="grid gap-px border-t border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
            <div key={item.label} className="bg-card px-4 py-3">
                <p className={QUIET}>{item.label}</p>
                <p className="mt-1.5 text-[13px] tabular-nums text-foreground">
                    {item.value}
                </p>
                {item.sub && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        {item.sub}
                    </p>
                )}
            </div>
        ))}
    </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────
const DailyReportManager = () => {
    const { confirm } = useConfirm();
    const { activeOutlet } = useAdmin();
    const navigate = useNavigate();
    const today = toLocalDateStr();

    const [view, setView] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
    const [selectedDate, setSelectedDate] = useState(today);
    const [dailyMode, setDailyMode] = useState('day'); // 'day' | 'period'
    const [periodEnd, setPeriodEnd] = useState(today);
    const [sellerMode, setSellerMode] = useState('top'); // 'top' | 'lowest'
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(
        new Date().getMonth() + 1
    );
    const [selectedWeekStart, setSelectedWeekStart] = useState(
        getWeekStart(today)
    );

    const [dailyData, setDailyData] = useState(null);
    const [monthlyData, setMonthlyData] = useState(null);
    const [weeklyData, setWeeklyData] = useState(null);
    const [targets, setTargets] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const [editingTarget, setEditingTarget] = useState(false);
    const [targetInput, setTargetInput] = useState('');
    const [targetNotes, setTargetNotes] = useState('');
    const [savingTarget, setSavingTarget] = useState(false);

    const [deletingInvoice, setDeletingInvoice] = useState(null);
    const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const failure = (e, fallback) => {
        console.error(e);
        setError(e?.response?.data?.message || fallback);
    };

    // ── fetch ────────────────────────────────────────────────────────────────
    const fetchDaily = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const params =
                dailyMode === 'period'
                    ? { date: selectedDate, end_date: periodEnd }
                    : { date: selectedDate };
            const res = await axios.get('/api/v1/admin/sales-report/daily', {
                params,
                headers: { ...authHeaders(), 'X-Active-Outlet': activeOutlet },
            });
            setDailyData(res.data);
        } catch (e) {
            failure(e, 'Could not load the daily figures.');
        } finally {
            setLoading(false);
        }
    }, [selectedDate, periodEnd, dailyMode, activeOutlet]);

    const fetchMonthly = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await axios.get('/api/v1/admin/sales-report/monthly', {
                params: { year: selectedYear, month: selectedMonth },
                headers: { ...authHeaders(), 'X-Active-Outlet': activeOutlet },
            });
            setMonthlyData(res.data);
        } catch (e) {
            failure(e, 'Could not load the monthly figures.');
        } finally {
            setLoading(false);
        }
    }, [selectedYear, selectedMonth, activeOutlet]);

    const fetchWeekly = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await axios.get('/api/v1/admin/sales-report/weekly', {
                params: { date: selectedWeekStart },
                headers: { ...authHeaders(), 'X-Active-Outlet': activeOutlet },
            });
            setWeeklyData(res.data);
        } catch (e) {
            failure(e, 'Could not load the weekly figures.');
        } finally {
            setLoading(false);
        }
    }, [selectedWeekStart, activeOutlet]);

    const fetchTargets = useCallback(async () => {
        try {
            const res = await axios.get('/api/v1/admin/sales-report/targets', {
                params: { year: selectedYear },
                headers: { ...authHeaders(), 'X-Active-Outlet': activeOutlet },
            });
            setTargets(res.data || []);
        } catch (e) {
            console.error(e);
        }
    }, [selectedYear, activeOutlet]);

    useEffect(() => {
        if (view === 'daily') fetchDaily();
        else if (view === 'weekly') fetchWeekly();
        else fetchMonthly();
    }, [view, fetchDaily, fetchWeekly, fetchMonthly]);

    useEffect(() => {
        if (view === 'monthly') fetchTargets();
    }, [view, selectedYear, fetchTargets]);

    // ── target ───────────────────────────────────────────────────────────────
    const currentTarget =
        (targets || []).find(
            (t) => t.year === selectedYear && t.month === selectedMonth
        ) || null;
    const targetRevenue = currentTarget?.target_revenue
        ? parseFloat(currentTarget.target_revenue)
        : 0;
    const netRevenue = parseFloat(
        monthlyData?.net_revenue ?? monthlyData?.total_revenue ?? 0
    );
    const targetPct =
        targetRevenue > 0
            ? Math.min((netRevenue / targetRevenue) * 100, 100)
            : 0;

    const openTargetEditor = () => {
        setTargetInput(targetRevenue > 0 ? String(targetRevenue) : '');
        setTargetNotes(currentTarget?.notes || '');
        setEditingTarget(true);
    };

    const saveTarget = async () => {
        if (!targetInput || isNaN(targetInput)) return;
        setSavingTarget(true);
        setError('');
        try {
            await axios.post(
                '/api/v1/admin/sales-report/targets',
                {
                    year: selectedYear,
                    month: selectedMonth,
                    target_revenue: parseFloat(targetInput),
                    notes: targetNotes || null,
                },
                {
                    headers: {
                        ...authHeaders(),
                        'X-Active-Outlet': activeOutlet,
                    },
                }
            );
            await fetchTargets();
            await fetchMonthly();
            setEditingTarget(false);
        } catch (e) {
            failure(e, 'Could not save the target.');
        } finally {
            setSavingTarget(false);
        }
    };

    // ── delete invoice ───────────────────────────────────────────────────────
    const openDeleteConfirm = (invoice) => {
        setDeletingInvoice(invoice);
        setDeleteError('');
        setDeleteConfirmVisible(true);
    };

    const confirmDelete = async () => {
        if (!deletingInvoice) return;
        setDeleting(true);
        setDeleteError('');
        try {
            await axios.delete(
                `/api/v1/admin/pos/invoices/${deletingInvoice.id}`,
                {
                    headers: {
                        ...authHeaders(),
                        'X-Active-Outlet': activeOutlet,
                    },
                }
            );
            if (view === 'daily') await fetchDaily();
            else if (view === 'weekly') await fetchWeekly();
            else await fetchMonthly();
            setDeleteConfirmVisible(false);
            setDeletingInvoice(null);
        } catch (e) {
            console.error('Delete failed:', e);
            setDeleteError(
                e?.response?.data?.message || 'Could not delete this receipt.'
            );
        } finally {
            setDeleting(false);
        }
    };

    const voidInvoice = async (invoice) => {
        const ok = await confirm({
            title: 'Void this invoice?',
            message:
                'Stock is restored and the invoice is marked voided. This is how a sale gets undone.',
            confirmLabel: 'Void invoice',
            cancelLabel: 'Keep it',
            danger: true,
        });
        if (!ok) return;
        setError('');
        try {
            await axios.post(`/api/v1/admin/pos/invoices/${invoice.id}/void`, {
                reason: 'Voided from admin',
            });
            await refresh();
        } catch (e) {
            failure(e, 'Could not void this invoice.');
        }
    };

    // ── navigation ───────────────────────────────────────────────────────────
    const prevMonth = () => {
        if (selectedMonth === 1) {
            setSelectedMonth(12);
            setSelectedYear((y) => y - 1);
        } else setSelectedMonth((m) => m - 1);
    };
    const nextMonth = () => {
        if (selectedMonth === 12) {
            setSelectedMonth(1);
            setSelectedYear((y) => y + 1);
        } else setSelectedMonth((m) => m + 1);
    };

    const prevDay = () => {
        if (dailyMode === 'period') {
            const span = Math.max(1, periodSpanDays(selectedDate, periodEnd));
            setSelectedDate((prev) => addDays(prev, -span));
            setPeriodEnd((prev) => addDays(prev, -span));
            return;
        }
        setSelectedDate((prev) => addDays(prev, -1));
    };
    const nextDay = () => {
        if (dailyMode === 'period') {
            const span = Math.max(1, periodSpanDays(selectedDate, periodEnd));
            setSelectedDate((prev) => addDays(prev, span));
            setPeriodEnd((prev) => addDays(prev, span));
            return;
        }
        setSelectedDate((prev) => addDays(prev, 1));
    };
    const prevWeek = () => setSelectedWeekStart((prev) => addDays(prev, -7));
    const nextWeek = () => setSelectedWeekStart((prev) => addDays(prev, 7));

    const go = (dir) =>
        view === 'daily'
            ? dir < 0
                ? prevDay
                : nextDay
            : view === 'weekly'
              ? dir < 0
                  ? prevWeek
                  : nextWeek
              : dir < 0
                ? prevMonth
                : nextMonth;

    const jumpToday = () => {
        const todayStr = toLocalDateStr();
        if (view === 'daily') {
            setSelectedDate(todayStr);
            setPeriodEnd(todayStr);
        } else if (view === 'weekly')
            setSelectedWeekStart(getWeekStart(todayStr));
        else {
            const now = new Date();
            setSelectedYear(now.getFullYear());
            setSelectedMonth(now.getMonth() + 1);
        }
    };

    // ── derived ──────────────────────────────────────────────────────────────
    const data =
        view === 'daily'
            ? dailyData
            : view === 'weekly'
              ? weeklyData
              : monthlyData;
    const sellers =
        sellerMode === 'top'
            ? (data?.top_sellers ?? [])
            : (data?.lowest_sellers ?? []);
    const unitLabel = useUnitLabel(activeOutlet);
    const invoices = data?.invoices ?? [];
    const breakdown = data?.daily_breakdown ?? [];

    const refresh = () =>
        view === 'daily'
            ? fetchDaily()
            : view === 'weekly'
              ? fetchWeekly()
              : fetchMonthly();
    const exportCurrent = () => {
        if (view === 'daily')
            exportDailyCSV(
                dailyData,
                selectedDate,
                activeOutlet,
                dailyMode === 'period' ? periodEnd : undefined
            );
        else if (view === 'weekly')
            exportWeeklyCSV(weeklyData, selectedWeekStart, activeOutlet);
        else
            exportMonthlyCSV(
                monthlyData,
                selectedYear,
                selectedMonth,
                activeOutlet,
                targetRevenue,
                currentTarget
            );
    };

    const isDay = view === 'daily' && dailyMode === 'day';
    const orderCount =
        parseInt(data?.invoice_count ?? 0, 10) ||
        breakdown.reduce((sum, d) => sum + (d.invoices || 0), 0) ||
        invoices.length;

    const reportTitle =
        view === 'monthly'
            ? 'Monthly report'
            : view === 'weekly'
              ? 'Weekly report'
              : dailyMode === 'period'
                ? 'Period report'
                : 'Daily report';

    const rangeLabel =
        view === 'daily'
            ? dailyMode === 'period'
                ? `${formatPeriodRange(selectedDate, periodEnd)}  ·  ${periodSpanDays(selectedDate, periodEnd)} days`
                : new Date(selectedDate + 'T00:00:00').toLocaleDateString(
                      'en-US',
                      {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                      }
                  )
            : view === 'weekly'
              ? formatWeekRange(selectedWeekStart)
              : `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`;

    const periodDays =
        dailyMode === 'period' ? periodSpanDays(selectedDate, periodEnd) : 1;
    const weekDays = 7;
    const monthDays = new Date(selectedYear, selectedMonth, 0).getDate();
    const now = new Date();
    const monthElapsed =
        selectedYear === now.getFullYear() &&
        selectedMonth === now.getMonth() + 1
            ? now.getDate()
            : monthDays;

    const spanForStrip =
        view === 'monthly'
            ? monthElapsed
            : view === 'weekly'
              ? weekDays
              : periodDays;
    const daysWithSales = breakdown.filter(
        (d) => parseFloat(d.revenue || 0) > 0
    );
    const bestDay = daysWithSales.length
        ? daysWithSales.reduce((a, b) =>
              parseFloat(a.revenue) >= parseFloat(b.revenue) ? a : b
          )
        : null;
    const avgPerDay =
        spanForStrip > 0
            ? parseInt(data?.total_items ?? 0, 10) / spanForStrip
            : 0;

    const stripItems = [
        {
            label: 'Best day',
            value: bestDay
                ? new Date(bestDay.day + 'T00:00:00').toLocaleDateString(
                      'en-US',
                      { weekday: 'short', day: 'numeric', month: 'short' }
                  )
                : 'None',
        },
        {
            label: 'Average per day',
            value: fmtNum(Math.round(avgPerDay)),
        },
        {
            label: 'Active days',
            value: `${daysWithSales.length} of ${spanForStrip}`,
        },
        {
            label: view === 'monthly' ? 'Projected month' : 'Net revenue',
            value:
                view === 'monthly'
                    ? fmtNum(Math.round(avgPerDay * monthDays))
                    : fmt(data?.net_revenue ?? data?.total_revenue),
        },
    ];

    return (
        <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
            {/* ── header ── */}
            <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        {getOutletName(activeOutlet)} · Operations
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(21px,2vw,27px)] leading-tight text-foreground">
                        {reportTitle}
                    </h1>
                    <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                        {rangeLabel}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Seg
                        value={view}
                        onChange={setView}
                        items={[
                            ['daily', 'Daily'],
                            ['weekly', 'Weekly'],
                            ['monthly', 'Monthly'],
                        ]}
                    />
                    <button
                        type="button"
                        onClick={refresh}
                        className={ICON}
                        title="Refresh"
                        aria-label="Refresh"
                    >
                        <RefreshCw
                            size={14}
                            className={loading ? 'animate-spin' : ''}
                        />
                    </button>
                    <button
                        type="button"
                        onClick={exportCurrent}
                        className={BTN}
                    >
                        <Download size={13} /> Export
                    </button>
                </div>
            </header>

            {error && (
                <p className="mt-4 flex items-center gap-2 border-l-2 border-destructive px-3 py-2 text-[12px] text-destructive">
                    <AlertCircle size={13} /> {error}
                </p>
            )}

            {/* ── period navigator ── */}
            <div className="mt-4 grid gap-3 border border-border bg-card px-4 py-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                <div className="flex items-center gap-3">
                    {view === 'daily' ? (
                        <Seg
                            value={dailyMode}
                            onChange={setDailyMode}
                            items={[
                                ['day', 'Day'],
                                ['period', 'Period'],
                            ]}
                        />
                    ) : (
                        <span className={QUIET}>
                            {view === 'weekly' ? 'Week of' : 'Month'}
                        </span>
                    )}
                    {view === 'daily' && dailyMode === 'period' && (
                        <span className="text-[11px] text-muted-foreground">
                            {periodSpanDays(selectedDate, periodEnd)} days
                            selected
                        </span>
                    )}
                </div>

                <div className="flex min-w-0 flex-nowrap items-center justify-center gap-1.5">
                    <button
                        type="button"
                        onClick={go(-1)}
                        className="inline-flex h-9 w-9 items-center justify-center border border-border text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                        title="Previous"
                        aria-label="Previous"
                    >
                        <ChevronLeft size={15} />
                    </button>

                    {view === 'daily' && dailyMode === 'period' && (
                        <div className={FIELD_BOX}>
                            <DateField
                                value={selectedDate}
                                onChange={(e) => {
                                    const v = e.target.value;
                                    setSelectedDate(v);
                                    if (v > periodEnd) setPeriodEnd(v);
                                }}
                                placeholder="From"
                                width="w-[100px] sm:w-[112px]"
                            />
                            <span className="shrink-0 text-[11px] text-muted-foreground">
                                to
                            </span>
                            <DateField
                                value={periodEnd}
                                minDate={selectedDate}
                                onChange={(e) => {
                                    const v = e.target.value;
                                    setPeriodEnd(v);
                                    if (v < selectedDate) setSelectedDate(v);
                                }}
                                placeholder="To"
                                width="w-[100px] sm:w-[112px]"
                            />
                        </div>
                    )}

                    {view === 'daily' && dailyMode === 'day' && (
                        <div className={FIELD_BOX}>
                            <DateField
                                value={selectedDate}
                                onChange={(e) =>
                                    setSelectedDate(e.target.value)
                                }
                                placeholder="Select date"
                                width="w-[108px] sm:w-[120px]"
                            />
                        </div>
                    )}

                    {view === 'weekly' && (
                        <div className={FIELD_BOX}>
                            <DateField
                                value={selectedWeekStart}
                                onChange={(e) =>
                                    setSelectedWeekStart(
                                        getWeekStart(e.target.value)
                                    )
                                }
                                placeholder="Week of"
                                width="w-[108px] sm:w-[120px]"
                            />
                        </div>
                    )}

                    {view === 'monthly' && (
                        <div className={FIELD_BOX}>
                            <HouseSelect
                                id="report-month"
                                ariaLabel="Month"
                                variant="inline"
                                value={String(selectedMonth)}
                                onChange={(val) =>
                                    setSelectedMonth(parseInt(val, 10))
                                }
                                options={MONTH_NAMES.map((name, idx) => ({
                                    label: name,
                                    value: String(idx + 1),
                                }))}
                            />
                            <HouseSelect
                                id="report-year"
                                ariaLabel="Year"
                                variant="inline"
                                value={String(selectedYear)}
                                onChange={(val) =>
                                    setSelectedYear(parseInt(val, 10))
                                }
                                options={[2024, 2025, 2026, 2027].map((yr) => ({
                                    label: String(yr),
                                    value: String(yr),
                                }))}
                            />
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={go(1)}
                        className="inline-flex h-9 w-9 items-center justify-center border border-border text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                        title="Next"
                        aria-label="Next"
                    >
                        <ChevronRight size={15} />
                    </button>
                </div>

                <div className="flex justify-start sm:justify-end">
                    <button
                        type="button"
                        onClick={jumpToday}
                        className="-my-2.5 px-1 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
                    >
                        Back to today
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="mt-4 space-y-4">
                    <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
                        {[0, 1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className="h-[76px] animate-pulse bg-card"
                            />
                        ))}
                    </div>
                    <div className="h-[260px] animate-pulse border border-border bg-card" />
                </div>
            ) : (
                <div className="mt-4 space-y-4">
                    {/* ── figures ── */}
                    <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
                        <Metric
                            label={unitLabel.sold}
                            value={fmtNum(data?.total_items)}
                        />
                        <Metric
                            label="Total sales"
                            value={fmt(data?.total_revenue)}
                        />
                        <Metric
                            label="Refunds"
                            value={fmt(data?.total_refunds)}
                            tone={
                                parseFloat(data?.total_refunds || 0) > 0
                                    ? 'text-destructive'
                                    : 'text-foreground'
                            }
                        />
                        {isDay ? (
                            <Metric
                                label="Average order"
                                value={fmt(data?.avg_order_value)}
                            />
                        ) : (
                            <Metric label="Orders" value={fmtNum(orderCount)} />
                        )}
                    </div>

                    {/* ── daily ── */}
                    {view === 'daily' && dailyMode === 'day' && (
                        <Panel title="Revenue through the day">
                            {invoices.length === 0 ? (
                                <Empty>Nothing recorded for this date</Empty>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b border-border">
                                                <Th>Time</Th>
                                                <Th>Invoice</Th>
                                                <Th>Client</Th>
                                                <Th className="text-right">
                                                    Items
                                                </Th>
                                                <Th className="text-right">
                                                    Total
                                                </Th>
                                                <Th className="text-right">
                                                    Payment
                                                </Th>
                                                <Th className="text-right">
                                                    {' '}
                                                </Th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {invoices.map((inv) => (
                                                <tr key={inv.id}>
                                                    <td className="px-4 py-3 text-[12.5px] tabular-nums text-muted-foreground">
                                                        {new Date(
                                                            inv.created_at
                                                        ).toLocaleTimeString(
                                                            'en-US',
                                                            {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            }
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-[12.5px] text-foreground">
                                                        {inv.invoice_number}
                                                    </td>
                                                    <td className="px-4 py-3 text-[12.5px] text-foreground">
                                                        {inv.order_source ===
                                                            'woocommerce' ||
                                                        inv.wc_order_id ? (
                                                            <span
                                                                className={
                                                                    QUIET
                                                                }
                                                            >
                                                                Online store
                                                            </span>
                                                        ) : inv.customer ? (
                                                            `${inv.customer.first_name || ''} ${inv.customer.last_name || ''}`.trim()
                                                        ) : (
                                                            <span className="text-muted-foreground">
                                                                Walk-in
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right text-[12.5px] tabular-nums text-muted-foreground">
                                                        {inv.items?.reduce(
                                                            (sum, item) =>
                                                                sum +
                                                                item.quantity,
                                                            0
                                                        ) || 0}
                                                    </td>
                                                    <td className="px-4 py-3 text-right text-[12.5px] tabular-nums text-foreground">
                                                        {fmt(inv.grand_total)}
                                                    </td>
                                                    <td className="px-4 py-3 text-right text-[11.5px] uppercase tracking-[0.12em] text-muted-foreground">
                                                        {(inv.payments ?? [])
                                                            .length
                                                            ? (
                                                                  inv.payments ??
                                                                  []
                                                              )
                                                                  .map((pay) =>
                                                                      pay.method.replaceAll(
                                                                          '_',
                                                                          ' '
                                                                      )
                                                                  )
                                                                  .join(' + ')
                                                            : inv.order_source ===
                                                                    'woocommerce' ||
                                                                inv.wc_order_id
                                                              ? 'Website'
                                                              : '—'}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center justify-end gap-0.5">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    navigate(
                                                                        `/admin/pos?action=clone&invoice=${inv.id}`
                                                                    )
                                                                }
                                                                className={
                                                                    ROW_ACTION
                                                                }
                                                                title="Clone invoice"
                                                                aria-label="Clone invoice"
                                                            >
                                                                <Copy
                                                                    size={13}
                                                                />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    navigate(
                                                                        `/admin/pos?action=refund&invoice=${inv.id}`
                                                                    )
                                                                }
                                                                className={
                                                                    ROW_ACTION
                                                                }
                                                                title="Refund"
                                                                aria-label="Refund"
                                                            >
                                                                <Undo2
                                                                    size={13}
                                                                />
                                                            </button>
                                                            {![
                                                                'void',
                                                                'refunded',
                                                            ].includes(
                                                                inv.status
                                                            ) && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        voidInvoice(
                                                                            inv
                                                                        )
                                                                    }
                                                                    className={
                                                                        ROW_ACTION
                                                                    }
                                                                    title="Void invoice"
                                                                    aria-label="Void invoice"
                                                                >
                                                                    <X
                                                                        size={
                                                                            13
                                                                        }
                                                                    />
                                                                </button>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openDeleteConfirm(
                                                                        inv
                                                                    )
                                                                }
                                                                className={`${ROW_ACTION} hover:text-destructive`}
                                                                title="Delete receipt"
                                                                aria-label="Delete receipt"
                                                            >
                                                                <Trash2
                                                                    size={13}
                                                                />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </Panel>
                    )}

                    {/* ── period / weekly / monthly trend ── */}
                    {!(view === 'daily' && dailyMode === 'day') && (
                        <Panel
                            title={
                                view === 'monthly'
                                    ? 'Revenue, day by day'
                                    : view === 'weekly'
                                      ? 'Seven days'
                                      : 'Revenue across the period'
                            }
                        >
                            <TrendBars
                                data={
                                    view === 'monthly'
                                        ? fillDays(
                                              breakdown,
                                              selectedYear,
                                              selectedMonth
                                          )
                                        : view === 'weekly'
                                          ? fillPeriodDays(
                                                breakdown,
                                                getWeekStart(selectedWeekStart),
                                                getWeekEnd(selectedWeekStart)
                                            )
                                          : fillPeriodDays(
                                                breakdown,
                                                selectedDate,
                                                periodEnd
                                            )
                                }
                                height={view === 'monthly' ? 168 : 148}
                            />
                            <StatStrip items={stripItems} />
                        </Panel>
                    )}

                    {/* ── target (monthly) ── */}
                    {view === 'monthly' && (
                        <Panel
                            title="Monthly target"
                            meta={currentTarget?.notes || undefined}
                            action={
                                !editingTarget && (
                                    <button
                                        type="button"
                                        onClick={openTargetEditor}
                                        className={QUIET}
                                        title="Edit target"
                                    >
                                        {targetRevenue > 0
                                            ? 'Edit'
                                            : 'Set target'}
                                    </button>
                                )
                            }
                        >
                            {editingTarget ? (
                                <div className="space-y-3 px-4 py-4">
                                    <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
                                        <label className="block">
                                            <span className={QUIET}>
                                                Target revenue
                                            </span>
                                            <input
                                                type="number"
                                                value={targetInput}
                                                onChange={(e) =>
                                                    setTargetInput(
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="20000"
                                                className="mt-1.5 w-full border-b border-border bg-transparent px-0 py-1.5 text-[13px] tabular-nums text-foreground outline-none focus:border-foreground/40"
                                            />
                                        </label>
                                        <label className="block">
                                            <span className={QUIET}>Note</span>
                                            <input
                                                value={targetNotes}
                                                onChange={(e) =>
                                                    setTargetNotes(
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Optional"
                                                className="mt-1.5 w-full border-b border-border bg-transparent px-0 py-1.5 text-[13px] text-foreground outline-none focus:border-foreground/40"
                                            />
                                        </label>
                                    </div>
                                    <div className="flex items-center gap-2 pt-1">
                                        <button
                                            type="button"
                                            onClick={saveTarget}
                                            disabled={
                                                savingTarget ||
                                                !targetInput ||
                                                isNaN(targetInput)
                                            }
                                            className={BTN}
                                        >
                                            {savingTarget ? (
                                                <RefreshCw
                                                    size={12}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <Check size={12} />
                                            )}{' '}
                                            Save target
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setEditingTarget(false)
                                            }
                                            className={`${QUIET} px-2`}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            ) : targetRevenue > 0 ? (
                                <div className="px-4 py-4">
                                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                                        <p className="text-[24px] leading-none tabular-nums text-foreground">
                                            {fmt(netRevenue)}
                                        </p>
                                        <p className={`${QUIET} tabular-nums`}>
                                            {Math.round(targetPct)}% of{' '}
                                            {fmt(targetRevenue)}
                                        </p>
                                    </div>
                                    <div className="mt-3">
                                        <Meter pct={targetPct} />
                                    </div>
                                    <p className="mt-2 text-[11.5px] text-muted-foreground">
                                        {targetRevenue - netRevenue > 0
                                            ? `${fmt(targetRevenue - netRevenue)} still to go this month`
                                            : `Target reached, ${fmt(netRevenue - targetRevenue)} over`}
                                    </p>
                                </div>
                            ) : (
                                <div className="px-4 py-4">
                                    <p className="text-[12.5px] text-muted-foreground">
                                        No target set for{' '}
                                        {MONTH_NAMES[selectedMonth - 1]}{' '}
                                        {selectedYear}.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={openTargetEditor}
                                        className={`${BTN} mt-3`}
                                    >
                                        <Target size={12} /> Set a target
                                    </button>
                                </div>
                            )}
                        </Panel>
                    )}

                    {/* ── sellers ── */}
                    <Panel
                        title={
                            sellerMode === 'top'
                                ? 'Best sellers'
                                : 'Slowest movers'
                        }
                        action={
                            <Seg
                                value={sellerMode}
                                onChange={setSellerMode}
                                items={[
                                    ['top', 'Best'],
                                    ['lowest', 'Slowest'],
                                ]}
                            />
                        }
                    >
                        {sellers.length === 0 ? (
                            <Empty>No sales recorded for this period</Empty>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-border">
                                            <Th className="w-12">#</Th>
                                            <Th>Piece</Th>
                                            <Th className="text-right">
                                                {unitLabel.sold}
                                            </Th>
                                            <Th className="text-right">
                                                Revenue
                                            </Th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {sellers.map((item, i) => (
                                            <tr
                                                key={`${item.product_sku || item.product_name}-${i}`}
                                            >
                                                <td className="px-4 py-3 text-[11.5px] tabular-nums text-muted-foreground">
                                                    {i + 1}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="text-[12.5px] text-foreground">
                                                        {item.product_name}
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                        {item.product_variant
                                                            ? variantLabel(
                                                                  item.product_variant
                                                              )
                                                            : 'No variant'}
                                                        {item.product_sku
                                                            ? `  ·  ${item.product_sku}`
                                                            : ''}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-right text-[12.5px] tabular-nums text-foreground">
                                                    {fmtNum(item.total_qty)}
                                                </td>
                                                <td className="px-4 py-3 text-right text-[12.5px] tabular-nums text-foreground">
                                                    {fmt(item.total_revenue)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Panel>

                    {/* ── category + payment ── */}
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Panel title="By category">
                            {(data?.category_breakdown ?? []).length === 0 ? (
                                <Empty>No category sales</Empty>
                            ) : (
                                <ul className="divide-y divide-border">
                                    {(data?.category_breakdown ?? []).map(
                                        (cat, i) => {
                                            const maxRev =
                                                parseFloat(
                                                    data.category_breakdown[0]
                                                        ?.total_revenue
                                                ) || 1;
                                            return (
                                                <li
                                                    key={`${cat.category}-${i}`}
                                                    className="px-4 py-3"
                                                >
                                                    <div className="flex items-baseline justify-between gap-3">
                                                        <p className="text-[12.5px] text-foreground">
                                                            {cat.category ||
                                                                'Uncategorised'}
                                                        </p>
                                                        <p className="text-[12.5px] tabular-nums text-foreground">
                                                            {fmt(
                                                                cat.total_revenue
                                                            )}
                                                        </p>
                                                    </div>
                                                    <div className="mt-2">
                                                        <Meter
                                                            pct={
                                                                (parseFloat(
                                                                    cat.total_revenue
                                                                ) /
                                                                    maxRev) *
                                                                100
                                                            }
                                                        />
                                                    </div>
                                                </li>
                                            );
                                        }
                                    )}
                                </ul>
                            )}
                        </Panel>

                        <Panel title="By payment method">
                            {(data?.payment_breakdown ?? []).length === 0 ? (
                                <Empty>No payments recorded</Empty>
                            ) : (
                                <ul className="divide-y divide-border">
                                    {(data?.payment_breakdown ?? []).map(
                                        (pay, i) => {
                                            const total =
                                                data.payment_breakdown.reduce(
                                                    (sum, row) =>
                                                        sum +
                                                        parseFloat(row.total),
                                                    0
                                                ) || 1;
                                            const pct =
                                                (parseFloat(pay.total) /
                                                    total) *
                                                100;
                                            return (
                                                <li
                                                    key={`${pay.method}-${i}`}
                                                    className="px-4 py-3"
                                                >
                                                    <div className="flex items-baseline justify-between gap-3">
                                                        <p className="flex items-center gap-2 text-[12.5px] capitalize text-foreground">
                                                            <span className="text-muted-foreground">
                                                                {PAY_ICONS[
                                                                    pay.method
                                                                ] ?? (
                                                                    <Banknote
                                                                        size={
                                                                            13
                                                                        }
                                                                    />
                                                                )}
                                                            </span>
                                                            {pay.method.replaceAll(
                                                                '_',
                                                                ' '
                                                            )}
                                                        </p>
                                                        <p className="text-[12.5px] tabular-nums text-foreground">
                                                            {fmt(pay.total)}
                                                        </p>
                                                    </div>
                                                    <div className="mt-2">
                                                        <Meter pct={pct} />
                                                    </div>
                                                </li>
                                            );
                                        }
                                    )}
                                </ul>
                            )}
                        </Panel>
                    </div>

                    {/* ── transactions for weekly / period ── */}
                    {view !== 'monthly' && invoices.length > 0 && (
                        <Panel title="Transactions">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-border">
                                            <Th>Invoice</Th>
                                            <Th>Client</Th>
                                            <Th className="text-right">
                                                Items
                                            </Th>
                                            <Th className="text-right">
                                                Total
                                            </Th>
                                            <Th className="text-right">
                                                Payment
                                            </Th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {invoices.map((inv) => (
                                            <tr key={inv.id}>
                                                <td className="px-4 py-3">
                                                    <p className="text-[12.5px] text-foreground">
                                                        {inv.invoice_number}
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                                                        {new Date(
                                                            inv.created_at
                                                        ).toLocaleDateString(
                                                            'en-US',
                                                            {
                                                                day: 'numeric',
                                                                month: 'short',
                                                            }
                                                        )}
                                                        {'  '}
                                                        {new Date(
                                                            inv.created_at
                                                        ).toLocaleTimeString(
                                                            'en-US',
                                                            {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            }
                                                        )}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-[12.5px] text-foreground">
                                                    {inv.order_source ===
                                                        'woocommerce' ||
                                                    inv.wc_order_id ? (
                                                        <span className={QUIET}>
                                                            Online store
                                                        </span>
                                                    ) : inv.customer ? (
                                                        `${inv.customer.first_name || ''} ${inv.customer.last_name || ''}`.trim()
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            Walk-in
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right text-[12.5px] tabular-nums text-muted-foreground">
                                                    {inv.items?.reduce(
                                                        (sum, item) =>
                                                            sum + item.quantity,
                                                        0
                                                    ) || 0}
                                                </td>
                                                <td className="px-4 py-3 text-right text-[12.5px] tabular-nums text-foreground">
                                                    {fmt(inv.grand_total)}
                                                </td>
                                                <td className="px-4 py-3 text-right text-[11.5px] uppercase tracking-[0.12em] text-muted-foreground">
                                                    {(inv.payments ?? []).length
                                                        ? (inv.payments ?? [])
                                                              .map((pay) =>
                                                                  pay.method.replaceAll(
                                                                      '_',
                                                                      ' '
                                                                  )
                                                              )
                                                              .join(' + ')
                                                        : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Panel>
                    )}
                </div>
            )}

            {/* ── delete receipt ── */}
            {deleteConfirmVisible && deletingInvoice && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d3542]/35 p-4"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setDeleteConfirmVisible(false);
                            setDeletingInvoice(null);
                        }
                    }}
                >
                    <div className="w-full max-w-[420px] border border-border bg-card">
                        <div className="border-b border-border px-5 py-3">
                            <h2 className="text-[13px] font-medium text-foreground">
                                Delete receipt
                            </h2>
                            <p className={`${QUIET} mt-1`}>
                                This cannot be undone
                            </p>
                        </div>
                        <div className="px-5 py-4">
                            <p className="text-[12.5px] leading-relaxed text-foreground">
                                Delete invoice{' '}
                                <span className="tabular-nums">
                                    {deletingInvoice.invoice_number}
                                </span>
                                ? Stock is returned to inventory and the
                                transaction leaves the record.
                            </p>
                            {deleteError && (
                                <p className="mt-3 flex items-center gap-2 text-[12px] text-destructive">
                                    <AlertCircle size={13} /> {deleteError}
                                </p>
                            )}
                        </div>
                        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setDeleteConfirmVisible(false);
                                    setDeletingInvoice(null);
                                }}
                                disabled={deleting}
                                className={`${QUIET} px-2 py-1 disabled:opacity-40`}
                            >
                                Keep it
                            </button>
                            <button
                                type="button"
                                onClick={confirmDelete}
                                disabled={deleting}
                                className="inline-flex items-center gap-2 border border-destructive px-3 py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground disabled:opacity-40"
                            >
                                {deleting ? (
                                    <RefreshCw
                                        size={12}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Trash2 size={12} />
                                )}
                                {deleting ? 'Deleting' : 'Delete receipt'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DailyReportManager;
