import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAdmin } from './pages/admin/AdminContext';
import { useQuery } from '@tanstack/react-query';
import API from '../api';
import RecentActivityWidget from './pages/admin/RecentActivityWidget';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ReferenceDot,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { cn } from '@/lib/utils';

const TIMEFRAMES = ['day', 'week', 'month'] as const;
type Timeframe = (typeof TIMEFRAMES)[number];

const money = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* A changed figure tweens. Nothing else on this screen moves on its own. */
function useCountUp(target: number, duration = 700) {
    const [val, setVal] = useState(0);
    const prev = useRef(0);
    useEffect(() => {
        let raf = 0;
        const start = performance.now();
        const from = prev.current;
        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            setVal(from + (target - from) * eased);
            if (t < 1) raf = requestAnimationFrame(tick);
            else prev.current = target;
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, duration]);
    return val;
}

function Figure({
    label,
    value,
    size = 'md',
}: {
    label: string;
    value: string | number;
    size?: 'md' | 'lg';
}) {
    const animated = useCountUp(typeof value === 'number' ? value : 0);
    const display = typeof value === 'number' ? Math.round(animated).toLocaleString() : value;
    return (
        <div>
            <p className="text-[12px] text-muted-foreground">{label}</p>
            <p
                className={cn(
                    'mt-2 font-medium leading-none tabular-nums text-foreground',
                    size === 'lg' ? 'text-[32px]' : 'text-[22px]'
                )}
            >
                {display}
            </p>
        </div>
    );
}

const Panel = ({
    title,
    action,
    children,
    className,
}: {
    title?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) => (
    <section className={cn('rounded-xl border border-border bg-card', className)}>
        {(title || action) && (
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                {title ? (
                    <h2 className="text-[13px] font-medium text-foreground">{title}</h2>
                ) : (
                    <span />
                )}
                {action}
            </div>
        )}
        {children}
    </section>
);

export function Dashboard() {
    const { stats, activeOutlet, setActiveOutlet, OUTLET_CONFIG } = useAdmin();
    const [timeframe, setTimeframe] = useState<Timeframe>('month');
    const isAttire = activeOutlet === 'attire_lounge';

    const seriesKey = isAttire ? 'appointments' : 'sales';
    // The Attire Lounge outlet has no per-bucket revenue, so the series is
    // appointment counts. `isRevenue` drives every formatter and the title.
    const isRevenue = seriesKey === 'sales';
    const trendData = useMemo(() => {
        const raw = (stats.trends?.[timeframe] ?? []) as Array<Record<string, any>>;
        return raw.map((t, i) => ({
            name: t.name ?? t.label ?? t.date ?? t.period ?? `#${i + 1}`,
            value: Number(t[seriesKey] ?? 0),
        }));
    }, [stats, timeframe, seriesKey]);

    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
    const { data: daily } = useQuery({
        queryKey: ['sales-report-daily', todayStr, activeOutlet],
        queryFn: () => API.getDailySalesReport(todayStr),
    });

    const revenue = Number(daily?.total_revenue ?? stats.pos_summary?.total_revenue ?? 0);
    const invoicesToday = Number(daily?.invoice_count ?? stats.pos_summary?.invoice_count ?? 0);
    const refunds = Number(daily?.total_refunds ?? stats.pos_summary?.total_refunds ?? 0);
    const refundRate = revenue > 0 ? (refunds / revenue) * 100 : 0;

    const { data: invoicesRaw } = useQuery({
        queryKey: ['pos-invoices', 'recent', activeOutlet],
        queryFn: () => API.getPosInvoices({ per_page: 6 }),
    });
    const invoices = useMemo(() => {
        if (!invoicesRaw) return [];
        if (Array.isArray(invoicesRaw)) return invoicesRaw;
        if (Array.isArray((invoicesRaw as any).data)) return (invoicesRaw as any).data;
        return [];
    }, [invoicesRaw]);

    const kpis = isAttire
        ? [
              { label: 'Appointments', value: stats.appointments ?? 0 },
              { label: 'Clients', value: stats.total_customers ?? 0 },
              { label: 'Products', value: stats.products ?? 0 },
              { label: 'Subscribers', value: stats.subscribers ?? 0 },
          ]
        : [
              { label: 'Menu items', value: stats.pos_products ?? 0 },
              { label: 'Total sales', value: stats.sales ?? 0 },
              { label: 'Stock alerts', value: stats.low_stock ?? 0 },
              { label: 'Daily orders', value: stats.daily_orders ?? 0 },
          ];

    const outlets = Object.entries(OUTLET_CONFIG ?? {}) as Array<[string, any]>;
    const activeRevenue = Number(stats.pos_summary?.total_revenue ?? revenue ?? 0);
    const lastPoint = trendData.length > 0 ? trendData[trendData.length - 1] : null;

    const today = new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    return (
        <div className="mx-auto w-full max-w-[1120px] space-y-8">

            {/* The day, over a bronze rule. */}
            <header className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-[28px] font-medium leading-tight text-foreground">Today</h1>
                    <p className="mt-1 text-[13px] tabular-nums text-muted-foreground">{today}</p>
                    <div className="mt-3 h-px w-12 bg-primary/60" />
                </div>
                <p className="text-[12px] text-muted-foreground">
                    {isAttire ? 'Appointments and client activity' : 'Sales and inventory activity'}
                </p>
            </header>

            {/* Takings, as a line in the ledger. */}
            <section className="rounded-xl border border-border bg-card">
                <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                    <div className="p-5">
                        <p className="text-[12px] text-muted-foreground">Takings today</p>
                        <p className="mt-2 text-[32px] font-medium leading-none tabular-nums text-foreground">
                            ${money(revenue)}
                        </p>
                    </div>
                    <div className="p-5">
                        <Figure label="Invoices" value={invoicesToday} />
                    </div>
                    <div className="p-5">
                        <div className="flex items-baseline justify-between gap-2">
                            <p className="text-[12px] text-muted-foreground">Refund rate</p>
                            <span className="text-[12px] text-muted-foreground">
                                {refundRate < 5 ? 'Healthy' : 'Watch'}
                            </span>
                        </div>
                        <p className="mt-2 text-[22px] font-medium leading-none tabular-nums text-foreground">
                            {refundRate.toFixed(1)}%
                        </p>
                        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                                className="h-full rounded-full bg-primary transition-[width] duration-500"
                                style={{ width: `${Math.min(100, (refundRate / 15) * 100)}%` }}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Four figures, nothing else in the card. */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {kpis.map((k) => (
                    <div key={k.label} className="rounded-xl border border-border bg-card p-4">
                        <Figure label={k.label} value={k.value} size="lg" />
                    </div>
                ))}
            </div>

            {/* Chart leads; the channel list sits beside it, not as a second chart. */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Panel
                    className="lg:col-span-2"
                    title={isRevenue ? 'Revenue trend' : 'Appointments trend'}
                    action={
                        <div className="flex gap-0.5 rounded-lg bg-secondary p-0.5">
                            {TIMEFRAMES.map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setTimeframe(t)}
                                    className={cn(
                                        'rounded-md px-2.5 py-1 text-[12px] capitalize transition-colors duration-150',
                                        timeframe === t
                                            ? 'bg-card text-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                    )}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    }
                >
                    <div className="h-[320px] w-full p-4">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                            <AreaChart data={trendData} margin={{ left: -8, right: 8, top: 8, bottom: 0 }}>
                                <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
                                <XAxis
                                    dataKey="name"
                                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                                    tickLine={false}
                                    axisLine={false}
                                    dy={6}
                                />
                                <YAxis
                                    tickFormatter={(v: number) =>
                                        isRevenue
                                            ? v >= 1000
                                                ? `$${(v / 1000).toFixed(1)}k`
                                                : `$${v}`
                                            : v >= 1000
                                              ? `${(v / 1000).toFixed(1)}k`
                                              : `${v}`
                                    }
                                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                                    tickLine={false}
                                    axisLine={false}
                                    width={44}
                                    tickCount={5}
                                />
                                <Tooltip
                                    cursor={{ stroke: 'hsl(var(--border))' }}
                                    formatter={(value: any) =>
                                        isRevenue
                                            ? [`$${money(Number(value))}`, 'Revenue']
                                            : [`${Number(value).toLocaleString()}`, 'Appointments']
                                    }
                                    contentStyle={{
                                        fontSize: 12,
                                        borderRadius: 10,
                                        border: '1px solid hsl(var(--border))',
                                        background: 'hsl(var(--card))',
                                        color: 'hsl(var(--foreground))',
                                        boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
                                    }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="value"
                                    stroke="hsl(var(--primary))"
                                    strokeWidth={1.5}
                                    fill="hsl(var(--primary) / 0.08)"
                                    dot={false}
                                    activeDot={false}
                                />
                                {lastPoint && (
                                    <ReferenceDot
                                        x={lastPoint.name}
                                        y={lastPoint.value}
                                        r={3}
                                        fill="hsl(var(--primary))"
                                        stroke="none"
                                    />
                                )}
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Panel>

                <Panel title="Sales channels">
                    <div className="p-2">
                        {outlets.map(([key, cfg]) => {
                            const active = key === activeOutlet;
                            return (
                                <div
                                    key={key}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setActiveOutlet(key)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            setActiveOutlet(key);
                                        }
                                    }}
                                    className={cn(
                                        'flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150',
                                        active ? 'bg-secondary' : 'hover:bg-secondary/60'
                                    )}
                                >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <span
                                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                                            style={{ backgroundColor: cfg.color }}
                                        />
                                        <span className="truncate text-[13px] text-foreground">
                                            {cfg.label}
                                        </span>
                                        {active && (
                                            <span className="text-[12px] text-muted-foreground">
                                                active
                                            </span>
                                        )}
                                    </div>
                                    <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">
                                        {active ? `$${money(activeRevenue)}` : '—'}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </Panel>
            </div>

            {/* Invoices and the activity feed. */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Panel className="lg:col-span-2" title="Recent invoices">
                    {invoices.length === 0 ? (
                        <p className="px-5 py-10 text-center text-[13px] text-muted-foreground">
                            No invoices yet for this outlet
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-[13px]">
                                <thead>
                                    <tr className="text-left text-[12px] text-muted-foreground">
                                        <th className="px-5 py-2 font-normal">Ref</th>
                                        <th className="px-5 py-2 font-normal">Customer</th>
                                        <th className="px-5 py-2 text-right font-normal">Amount</th>
                                        <th className="px-5 py-2 font-normal">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {invoices.map((inv: any, i: number) => {
                                        const refId =
                                            inv.invoice_number ||
                                            (inv.id ? `INV-${String(inv.id).padStart(4, '0')}` : `#${i + 1}`);
                                        const customerName =
                                            typeof inv.customer === 'object' && inv.customer?.name
                                                ? inv.customer.name
                                                : typeof inv.customer === 'string'
                                                  ? inv.customer
                                                  : inv.customer_name || 'Walk-in';
                                        const totalAmt = Number(
                                            inv.grand_total ?? inv.total ?? inv.amount ?? 0
                                        );
                                        const status = (inv.status || 'pending').toLowerCase();
                                        const tone =
                                            status === 'paid' || status === 'completed'
                                                ? 'text-[hsl(150_40%_62%)]'
                                                : status === 'refunded' ||
                                                    status === 'void' ||
                                                    status === 'voided' ||
                                                    status === 'cancelled'
                                                  ? 'text-destructive'
                                                  : 'text-muted-foreground';

                                        return (
                                            <tr
                                                key={inv.id ?? i}
                                                className="border-t border-border transition-colors duration-150 hover:bg-secondary/50"
                                            >
                                                <td className="px-5 py-2.5 font-mono text-[12px] text-muted-foreground">
                                                    {refId}
                                                </td>
                                                <td className="px-5 py-2.5 text-foreground">
                                                    {customerName}
                                                </td>
                                                <td className="px-5 py-2.5 text-right tabular-nums text-foreground">
                                                    ${money(totalAmt)}
                                                </td>
                                                <td className="px-5 py-2.5">
                                                    <span className={cn('capitalize', tone)}>
                                                        {status}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Panel>

                <section className="rounded-xl border border-border bg-card p-5">
                    <RecentActivityWidget />
                </section>
            </div>
        </div>
    );
}

export default Dashboard;