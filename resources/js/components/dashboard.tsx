import React, { useMemo, useState } from 'react';
import { useAdmin } from './pages/admin/AdminContext';
import { useQuery } from '@tanstack/react-query';
import API from '../api';
import RecentActivityWidget from './pages/admin/RecentActivityWidget';
import { Link } from 'react-router-dom';
import Skeleton from './common/Skeleton';
import { cn } from '@/lib/utils';

const TIMEFRAMES = ['day', 'week', 'month'] as const;
type Timeframe = (typeof TIMEFRAMES)[number];

const money = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const MICRO = 'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';

const Panel = ({
    title,
    action,
    children,
    className = '',
}: {
    title?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) => (
    <section className={cn('border border-border bg-card', className)}>
        {(title || action) && (
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5">
                {title ? <h2 className="text-[12.5px] font-medium text-foreground">{title}</h2> : <span />}
                {action}
            </header>
        )}
        {children}
    </section>
);

const Figure = ({ label, value, tone = 'text-foreground', loading = false }: { label: string; value?: string | number; tone?: string; loading?: boolean }) => (
    <div className="bg-card px-4 py-4">
        <p className={MICRO}>{label}</p>
        {loading ? (
            <Skeleton className="mt-2 h-[20px] w-20" />
        ) : (
            <p className={cn('mt-2 text-[20px] leading-none tabular-nums', tone)}>{value}</p>
        )}
    </div>
);

/**
 * The trend, drawn by hand: one 1px line, one 10% wash under it, a hairline
 * baseline, and the range named at each end. No chart library, no gridlines,
 * no hover box.
 */
const Trend = ({
    points,
    isRevenue,
    label,
}: {
    points: Array<{ name: string; value: number }>;
    isRevenue: boolean;
    label: string;
}) => {
    const W = 800;
    const H = 180;
    const PAD = 8;

    if (points.length === 0) {
        return <p className="px-4 py-12 text-center text-[12px] text-muted-foreground">No data for this range</p>;
    }

    const max = Math.max(...points.map((p) => p.value), 1);
    const x = (i: number) => PAD + (i * (W - PAD * 2)) / Math.max(1, points.length - 1);
    const y = (v: number) => H - PAD - (v / max) * (H - PAD * 2);

    const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
    const wash = `${line} L${x(points.length - 1).toFixed(1)},${H - PAD} L${x(0).toFixed(1)},${H - PAD} Z`;
    const peak = points.reduce((a, b) => (b.value > a.value ? b : a), points[0]);

    const fmt = (v: number) => (isRevenue ? `$${money(v)}` : v.toLocaleString());

    return (
        <div className="px-4 pb-3 pt-4">
            <div className="flex items-baseline justify-between gap-3">
                <p className={MICRO}>{label}</p>
                <p className="text-[10px] tabular-nums uppercase tracking-[0.16em] text-muted-foreground">
                    Peak {fmt(peak.value)}
                </p>
            </div>

            <svg
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                className="mt-3 h-[190px] w-full"
                role="img"
                aria-label={`${label}: peak ${fmt(peak.value)}`}
            >
                <line
                    x1={0}
                    y1={H - PAD}
                    x2={W}
                    y2={H - PAD}
                    stroke="hsl(var(--border))"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                />
                <path d={wash} fill="hsl(var(--primary) / 0.10)" />
                <path
                    d={line}
                    fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>

            <div className="mt-1 flex items-center justify-between gap-3 text-[10px] tabular-nums uppercase tracking-[0.16em] text-muted-foreground">
                <span>{points[0].name}</span>
                <span>{points[points.length - 1].name}</span>
            </div>
        </div>
    );
};

export function Dashboard() {
    const { stats, statsLoading, activeOutlet, setActiveOutlet, OUTLET_CONFIG } = useAdmin();
    const [timeframe, setTimeframe] = useState<Timeframe>('month');

    const isAttire = activeOutlet === 'attire_lounge';
    const seriesKey = isAttire ? 'appointments' : 'sales';
    const isRevenue = seriesKey === 'sales';

    const trendData = useMemo(() => {
        const raw = ((stats as any).trends?.[timeframe] ?? []) as Array<Record<string, any>>;
        return raw.map((t, i) => ({
            name: t.name ?? t.label ?? t.date ?? t.period ?? `#${i + 1}`,
            value: Number(t[seriesKey] ?? 0),
        }));
    }, [stats, timeframe, seriesKey]);

    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
    const { data: daily, isLoading: dailyLoading } = useQuery({
        queryKey: ['sales-report-daily', todayStr, activeOutlet],
        queryFn: () => API.getDailySalesReport(todayStr),
    });

    const revenue = Number((daily as any)?.total_revenue ?? (stats as any).pos_summary?.total_revenue ?? 0);
    const invoicesToday = Number((daily as any)?.invoice_count ?? (stats as any).pos_summary?.invoice_count ?? 0);
    const refunds = Number((daily as any)?.total_refunds ?? (stats as any).pos_summary?.total_refunds ?? 0);
    const refundRate = revenue > 0 ? (refunds / revenue) * 100 : 0;

    // The ledger row reads daily-with-stats-fallback, so it is only settled
    // once both have landed; until then it shows shapes, not invented zeros.
    const ledgerLoading = statsLoading || dailyLoading;

    const { data: invoicesRaw, isLoading: invoicesLoading } = useQuery({
        queryKey: ['pos-invoices', 'recent', activeOutlet],
        queryFn: () => API.getPosInvoices({ per_page: 6 }),
    });

    const invoices = useMemo(() => {
        if (!invoicesRaw) return [];
        if (Array.isArray(invoicesRaw)) return invoicesRaw as any[];
        if (Array.isArray((invoicesRaw as any).data)) return (invoicesRaw as any).data as any[];
        return [];
    }, [invoicesRaw]);

    const kpis = isAttire
        ? [
              { label: 'Appointments', value: (stats as any).appointments ?? 0 },
              { label: 'Clients', value: (stats as any).total_customers ?? 0 },
              { label: 'Products', value: (stats as any).products ?? 0 },
              { label: 'Stock alerts', value: (stats as any).low_stock ?? 0 },
          ]
        : [
              { label: 'Menu items', value: (stats as any).pos_products ?? 0 },
              { label: 'Total sales', value: (stats as any).sales ?? 0 },
              { label: 'Stock alerts', value: (stats as any).low_stock ?? 0 },
              { label: 'Daily orders', value: (stats as any).daily_orders ?? 0 },
          ];

    // ── needs attention ──────────────────────────────────────────────
    // Counts already ride along in the stats payload (outlet-scoped where the
    // balance is outlet-scoped); the strip only exists when something wants a
    // hand, so a quiet morning stays quiet.
    const catalogueTo =
        activeOutlet === 'nile'
            ? '/admin/shoe-manager'
            : activeOutlet === 'caffeine' || activeOutlet === 'kravat'
              ? '/admin/drink-manager'
              : '/admin/pos-products';
    const attention = [
        {
            key: 'out',
            count: Number((stats as any).out_of_stock ?? 0),
            label: 'Out of stock',
            to: catalogueTo,
            destructive: true,
        },
        {
            key: 'low',
            count: Number((stats as any).low_stock ?? 0),
            label: 'Low stock',
            to: catalogueTo,
            destructive: false,
        },
        {
            key: 'appt',
            count: Number((stats as any).pending_appointments ?? 0),
            label: 'Pending appointments',
            to: '/admin/appointments',
            destructive: false,
        },
        {
            key: 'gift',
            count: Number((stats as any).pending_gifts ?? 0),
            label: 'Pending gifts',
            to: '/admin/customize-gift',
            destructive: false,
        },
    ].filter((i) => i.count > 0);

    const outlets = Object.entries(OUTLET_CONFIG ?? {}) as Array<[string, any]>;
    const activeRevenue = Number((stats as any).pos_summary?.total_revenue ?? revenue ?? 0);
    const outletName = (OUTLET_CONFIG as any)?.[activeOutlet]?.label ?? 'Admin';

    const today = new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    return (
        <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
            {/* ── header ── */}
            <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className={cn(MICRO, 'text-[#7a5c40] dark:text-[#b18a62]')}>{outletName} · Operations</p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Overview
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">{today}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        to="/admin/pos"
                        className="press inline-flex h-9 items-center border border-primary bg-primary px-3.5 text-[12px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
                    >
                        Open POS
                    </Link>
                    <Link
                        to="/admin/appointments"
                        className="press inline-flex h-9 items-center border border-border px-3.5 text-[12px] text-foreground transition-colors duration-150 hover:bg-secondary"
                    >
                        New appointment
                    </Link>
                    <Link
                        to="/admin/ai"
                        title="Ask Attire AI"
                        className="press inline-flex h-9 items-center border border-border px-3.5 text-[12px] text-foreground transition-colors duration-150 hover:bg-secondary"
                    >
                        Ask Attire AI
                    </Link>
                </div>
            </header>

            <div className="mt-4 space-y-4">
                {/* ── needs attention ── */}
                {attention.length > 0 && (
                    <section
                        aria-label="Needs attention"
                        className="border border-border bg-card"
                    >
                        <div className="flex flex-wrap items-stretch">
                            <p
                                className={cn(
                                    MICRO,
                                    'flex items-center px-4 py-2.5'
                                )}
                            >
                                Needs attention
                            </p>
                            {attention.map((item) => (
                                <Link
                                    key={item.key}
                                    to={item.to}
                                    className="group press flex items-baseline gap-2 border-l border-border px-4 py-2.5 transition-colors duration-150 hover:bg-secondary/60"
                                >
                                    <span
                                        className={cn(
                                            'text-[16px] leading-none tabular-nums',
                                            item.destructive
                                                ? 'text-destructive'
                                                : 'text-foreground'
                                        )}
                                    >
                                        {item.count}
                                    </span>
                                    <span className="text-[12px] text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
                                        {item.label}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* ── today, as one ledger row ── */}
                <section className="border border-border bg-card">
                    <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-3">
                        <div className="bg-card px-4 py-4">
                            <p className={MICRO}>Takings today</p>
                            {ledgerLoading ? (
                                <Skeleton className="mt-2 h-[20px] w-24" />
                            ) : (
                                <p className="mt-2 text-[20px] leading-none tabular-nums text-foreground">
                                    ${money(revenue)}
                                </p>
                            )}
                        </div>
                        <Figure label="Invoices" value={invoicesToday.toLocaleString()} loading={ledgerLoading} />
                        <div className="bg-card px-4 py-4">
                            <p className={MICRO}>Refund rate</p>
                            {ledgerLoading ? (
                                <Skeleton className="mt-2 h-[20px] w-14" />
                            ) : (
                                <p className="mt-2 text-[20px] leading-none tabular-nums text-foreground">
                                    {refundRate.toFixed(1)}%
                                </p>
                            )}
                            <div className="mt-3 h-[2px] w-full bg-border">
                                <div
                                    className="h-full bg-primary"
                                    style={{ width: `${Math.min(100, (refundRate / 15) * 100)}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── four figures ── */}
                <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
                    {kpis.map((k) => (
                        <Figure
                            key={k.label}
                            label={k.label}
                            value={Number(k.value).toLocaleString()}
                            loading={statsLoading}
                        />
                    ))}
                </div>

                {/* ── trend and channels ── */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <Panel
                        className="lg:col-span-2"
                        title={isRevenue ? 'Revenue trend' : 'Appointments trend'}
                        action={
                            <div className="flex h-8 items-center border border-border">
                                {TIMEFRAMES.map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setTimeframe(t)}
                                        aria-pressed={timeframe === t}
                                        className={cn(
                                            'flex h-full items-center px-2.5 text-[12px] capitalize transition-colors duration-150',
                                            timeframe === t
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                                        )}
                                    >
                                        {t}
                                    </button>
                                ))}
                            </div>
                        }
                    >
                        {statsLoading ? (
                            <div className="px-4 pb-3 pt-4">
                                <Skeleton className="h-[190px] w-full" />
                            </div>
                        ) : (
                            <Trend
                                points={trendData}
                                isRevenue={isRevenue}
                                label={timeframe === 'day' ? 'This day' : timeframe === 'week' ? 'This week' : 'This month'}
                            />
                        )}
                    </Panel>

                    <Panel title="Sales channels">
                        <ul className="divide-y divide-border">
                            {outlets.map(([key, cfg]) => {
                                const active = key === activeOutlet;
                                return (
                                    <li key={key}>
                                        <button
                                            type="button"
                                            onClick={() => setActiveOutlet(key)}
                                            aria-pressed={active}
                                            className={cn(
                                                'flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150',
                                                active ? 'bg-secondary' : 'hover:bg-secondary/60'
                                            )}
                                        >
                                            <span className="flex min-w-0 items-center gap-2.5">
                                                <span
                                                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                                                    style={{ backgroundColor: cfg.color }}
                                                    aria-hidden="true"
                                                />
                                                <span
                                                    className={cn(
                                                        'truncate text-[12.5px]',
                                                        active ? 'font-medium text-foreground' : 'text-foreground'
                                                    )}
                                                >
                                                    {cfg.label}
                                                </span>
                                            </span>
                                            <span className="shrink-0 text-[12.5px] tabular-nums text-muted-foreground">
                                                {active ? (
                                                    statsLoading ? (
                                                        <Skeleton className="inline-block h-[14px] w-16 align-middle" />
                                                    ) : (
                                                        `$${money(activeRevenue)}`
                                                    )
                                                ) : (
                                                    '—'
                                                )}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </Panel>
                </div>

                {/* ── invoices and activity ── */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <Panel
                        className="lg:col-span-2"
                        title="Recent invoices"
                        action={
                            <Link
                                to="/admin/sales-history"
                                className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                            >
                                View all
                            </Link>
                        }
                    >
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-border">
                                            <th className={cn(MICRO, 'px-4 py-2 text-left font-medium')}>Ref</th>
                                            <th className={cn(MICRO, 'px-4 py-2 text-left font-medium')}>Customer</th>
                                            <th className={cn(MICRO, 'px-4 py-2 text-right font-medium')}>Amount</th>
                                            <th className={cn(MICRO, 'px-4 py-2 text-left font-medium')}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {invoicesLoading ? (
                                            [0, 1, 2, 3].map((i) => (
                                                <tr
                                                    key={i}
                                                    className="border-b border-border last:border-0"
                                                >
                                                    <td className="px-4 py-2.5">
                                                        <Skeleton className="h-[14px] w-16" />
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <Skeleton className="h-[14px] w-28" />
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right">
                                                        <Skeleton className="ml-auto h-[14px] w-12" />
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <Skeleton className="h-[14px] w-14" />
                                                    </td>
                                                </tr>
                                            ))
                                        ) : invoices.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={4}
                                                    className="px-4 py-10 text-center text-[12px] text-muted-foreground"
                                                >
                                                    No invoices yet
                                                </td>
                                            </tr>
                                        ) : (
                                            invoices.map((inv: any, i: number) => {
                                            const refId =
                                                inv.invoice_number ||
                                                (inv.id ? `INV-${String(inv.id).padStart(4, '0')}` : `#${i + 1}`);
                                            const customerName =
                                                typeof inv.customer === 'object' && inv.customer?.name
                                                    ? inv.customer.name
                                                    : typeof inv.customer === 'string'
                                                      ? inv.customer
                                                      : inv.customer_name || 'Walk-in';
                                            const totalAmt = Number(inv.grand_total ?? inv.total ?? inv.amount ?? 0);
                                            const status = (inv.status || 'pending').toLowerCase();
                                            const dead = ['refunded', 'void', 'voided', 'cancelled'].includes(status);
                                            const done = ['paid', 'completed'].includes(status);

                                            return (
                                                <tr key={inv.id ?? i} className="border-b border-border transition-colors duration-150 last:border-0 hover:bg-secondary/50">
                                                    <td className="px-4 py-2.5 text-[12px] tabular-nums text-muted-foreground">
                                                        <Link
                                                            to="/admin/sales-history"
                                                            className="text-foreground/80 underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline"
                                                        >
                                                            {refId}
                                                        </Link>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-[12.5px] text-foreground">
                                                        {customerName}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right text-[12.5px] tabular-nums text-foreground">
                                                        ${money(totalAmt)}
                                                    </td>
                                                    <td
                                                        className={cn(
                                                            'px-4 py-2.5 text-[12px] capitalize',
                                                            dead
                                                                ? 'text-destructive'
                                                                : done
                                                                  ? 'text-foreground'
                                                                  : 'text-muted-foreground'
                                                        )}
                                                    >
                                                        {status}
                                                    </td>
                                                </tr>
                                            );
                                        }))}
                                    </tbody>
                                </table>
                            </div>
                    </Panel>

                    <Panel title="Recent activity">
                        <div className="px-4 py-3">
                            <RecentActivityWidget />
                        </div>
                    </Panel>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;