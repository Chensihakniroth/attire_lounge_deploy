import React, { useState } from 'react';
import { RefreshCw, ArrowRight, ChevronDown, Play } from 'lucide-react';
import axios from 'axios';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { LumaSpin } from '../../ui/luma-spin';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const GHOST =
    'inline-flex h-10 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';

const timeAgo = (iso) => {
    if (!iso) return 'never';
    const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
};

const fmtTime = (iso) =>
    iso
        ? new Date(iso).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
          })
        : '—';

const STATUS_DOT = {
    success: 'bg-foreground',
    error: 'bg-destructive',
    skipped: 'bg-muted-foreground',
};

const StatusWord = ({ status }) => (
    <span className="inline-flex items-center gap-1.5">
        <span
            className={`h-1.5 w-1.5 ${STATUS_DOT[status] || STATUS_DOT.skipped}`}
        />
        <span className={MICRO}>{status}</span>
    </span>
);

const ErrorDetails = ({ details }) => {
    const [open, setOpen] = useState(false);
    const rows = Array.isArray(details) ? details : [];
    if (rows.length === 0) return null;

    return (
        <div className="mt-2">
            <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-destructive">
                <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
                {rows.length} error{rows.length === 1 ? '' : 's'} — details
            </button>
            {open && <div className="mt-2 space-y-2 border border-destructive/30 p-3">{rows.map((row, index) => (
                <div key={`${row.sku || 'error'}-${index}`} className="text-[11.5px] leading-[1.6]">
                    <p className="font-mono text-foreground">{row.sku || 'Sync error'}{row.name ? ` · ${row.name}` : ''}</p>
                    <p className="text-destructive">{row.message}</p>
                </div>
            ))}</div>}
        </div>
    );
};

const ChangeDetails = ({ details }) => {
    const [open, setOpen] = useState(false);
    const rows = Array.isArray(details) ? details : [];
    if (rows.length === 0) return null;

    return (
        <div className="mt-2.5">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
                <ChevronDown
                    size={12}
                    strokeWidth={1.6}
                    className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
                />
                {rows.length} change{rows.length === 1 ? '' : 's'}
            </button>
            {open && (
                <div className="mt-2 max-h-64 overflow-y-auto border border-border">
                    {rows.map((r, i) => (
                        <div
                            key={`${r.sku}-${i}`}
                            className="flex items-center justify-between gap-3 border-b border-border px-3 py-1.5 text-[11px] last:border-0"
                        >
                            <span className="shrink-0 font-mono text-[10.5px] text-foreground">
                                {r.sku}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-left text-muted-foreground">
                                {r.name}
                            </span>
                            <span className="shrink-0 whitespace-nowrap font-mono text-[10.5px] tabular-nums text-muted-foreground">
                                {r.from === null || r.from === undefined
                                    ? '—'
                                    : Number(r.from).toLocaleString()}
                                <ArrowRight
                                    size={9}
                                    strokeWidth={2}
                                    className="mx-1 inline"
                                />
                                <span className="text-foreground">
                                    {Number(r.to).toLocaleString()}
                                </span>
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const JobSection = ({ job, onRun, running }) => {
    const last = job.last_run;
    const isError = last?.status === 'error';

    const figures = [
        { label: 'Last run', value: timeAgo(last?.created_at) },
        { label: 'Matched', value: last?.matched ?? '—' },
        { label: 'Changed', value: last?.changed ?? '—' },
        {
            label: 'Duration',
            value:
                last?.duration_ms != null
                    ? `${(last.duration_ms / 1000).toFixed(1)}s`
                    : '—',
        },
    ];

    return (
        <section className="border border-border bg-card">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-5 py-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-serif text-[19px] leading-tight text-foreground">
                            {job.label}
                        </h2>
                        {last && <StatusWord status={last.status} />}
                    </div>
                    <p className="mt-1.5 max-w-[62ch] text-[12.5px] leading-[1.7] text-muted-foreground">
                        {job.summary}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-foreground">
                            {job.source}
                        </span>
                        <ArrowRight
                            size={11}
                            strokeWidth={1.6}
                            className="text-muted-foreground"
                        />
                        <span className="text-[11px] text-foreground">
                            {job.target}
                        </span>
                        <span className={`${MICRO} ml-1`}>Runs hourly</span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => onRun(job.key)}
                    disabled={!!running}
                    className="inline-flex h-10 shrink-0 items-center gap-2 bg-primary px-4 text-[11px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
                >
                    {running === job.key ? (
                        <RefreshCw size={12} className="animate-spin" />
                    ) : (
                        <Play size={12} strokeWidth={2} />
                    )}
                    {running === job.key ? 'Running' : 'Run now'}
                </button>
            </div>

            <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
                {figures.map((f) => (
                    <div key={f.label} className="bg-card px-4 py-3">
                        <p className={MICRO}>{f.label}</p>
                        <p className="mt-1.5 font-mono text-[12.5px] tabular-nums text-foreground">
                            {f.value}
                        </p>
                    </div>
                ))}
            </div>

            {last && (
                <div className="border-t border-border px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                            <p
                                className={`max-w-[80ch] text-[12.5px] leading-[1.7] ${
                                    isError
                                        ? 'text-destructive'
                                        : 'text-foreground'
                                }`}
                            >
                                {last.message}
                            </p>
                            {last.not_on_store > 0 && (
                                <p className="mt-1 text-[11.5px] text-muted-foreground">
                                    {last.not_on_store} product
                                    {last.not_on_store === 1 ? '' : 's'} not
                                    published to the website, left alone.
                                </p>
                            )}
                        </div>
                        <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                            {fmtTime(last.created_at)}
                        </span>
                    </div>
                    <ChangeDetails details={last.details} />
                </div>
            )}

            {job.total_runs > 0 && job.total_errors > 0 && (
                <p className="border-t border-border px-5 py-2.5 text-[11px] tabular-nums text-destructive">
                    {job.total_errors} of {job.total_runs} runs reported an
                    error
                </p>
            )}
        </section>
    );
};

const SyncPos = () => {
    const queryClient = useQueryClient();
    const [running, setRunning] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');
    const [jobFilter, setJobFilter] = useState('all');
    const [logLimit, setLogLimit] = useState(25);

    const { data, isLoading, isFetching } = useQuery({
        queryKey: ['nile-sync'],
        queryFn: async () =>
            (
                await axios.get('/api/v1/admin/nile-sync', {
                    params: { limit: logLimit, ...(activeTab === 'logs' ? { status: 'error' } : {}) },
                })
            ).data,
        refetchInterval: 60000,
    });

    const runMutation = useMutation({
        mutationFn: async (job) =>
            (await axios.post('/api/v1/admin/nile-sync/run', { job })).data,
        onMutate: (job) => setRunning(job),
        onSettled: () => {
            setRunning(null);
            queryClient.invalidateQueries({ queryKey: ['nile-sync'] });
        },
    });

    if (isLoading) {
        return (
            <div className="flex justify-center py-32">
                <LumaSpin size="lg" />
            </div>
        );
    }

    const jobs = data?.jobs || [];
    const runs = data?.runs || [];

    return (
        <div className="mx-auto mt-4 max-w-[1120px] px-4 pb-16 font-sans text-foreground sm:px-6">
            <header className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Storefront
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Nile sync
                    </h1>
                    <p className="mt-1.5 max-w-[70ch] text-[12.5px] leading-[1.7] text-muted-foreground">
                        The Nile outlet and nilecambodia.com each own different
                        facts, so two jobs run in opposite directions. Prices
                        follow the website, because that is where promotions are
                        set. Stock follows the POS, because that is where the
                        shoes physically are.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() =>
                        queryClient.invalidateQueries({
                            queryKey: ['nile-sync'],
                        })
                    }
                    className={GHOST}
                >
                    <RefreshCw
                        size={13}
                        strokeWidth={1.6}
                        className={isFetching ? 'animate-spin' : ''}
                    />
                    Refresh
                </button>
            </header>

            <div className="mt-4 flex gap-2 border-b border-border" role="tablist" aria-label="Nile sync views">
                {[{ key: 'overview', label: 'Overview' }, { key: 'logs', label: `Logs${(data?.error_count || 0) ? ` · ${data.error_count} errors` : ''}` }].map((tab) => (
                    <button key={tab.key} type="button" role="tab" aria-selected={activeTab === tab.key} onClick={() => setActiveTab(tab.key)} className={`border-b-2 px-3 py-3 text-[10.5px] uppercase tracking-[0.16em] transition-colors ${activeTab === tab.key ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
                        {tab.label}
                    </button>
                ))}
            </div>

            {activeTab === 'overview' ? <div className="mt-4 space-y-4">
                {jobs.map((job) => (
                    <JobSection
                        key={job.key}
                        job={job}
                        onRun={(j) => runMutation.mutate(j)}
                        running={running}
                    />
                ))}

                <section className="border border-border bg-card">
                    <div className="flex items-baseline justify-between border-b border-border px-5 py-3">
                        <h2 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-foreground">
                            Run history
                        </h2>
                        <span className="text-[11px] tabular-nums text-muted-foreground">
                            {runs.length} of the latest {logLimit}
                        </span>
                    </div>

                    {runs.length === 0 ? (
                        <p className="px-5 py-12 text-center text-[12px] text-muted-foreground">
                            No runs recorded yet. The first hourly run appears
                            here.
                        </p>
                    ) : (
                        runs.map((run) => (
                            <div
                                key={run.id}
                                className="border-b border-border px-5 py-3 last:border-0"
                            >
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                    <StatusWord status={run.status} />
                                    <span className="text-[11px] uppercase tracking-[0.12em] text-foreground">
                                        {run.job}
                                    </span>
                                    <span className="min-w-[200px] flex-1 text-[12px] text-muted-foreground">
                                        {run.message}
                                    </span>
                                    <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                                        {run.changed} changed · {run.matched}{' '}
                                        matched
                                    </span>
                                    <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                                        {fmtTime(run.created_at)}
                                    </span>
                                </div>
                                <ChangeDetails details={run.details} />
                                {run.status === 'error' && <ErrorDetails details={run.error_details} />}
                            </div>
                        ))
                    )}
                </section>
            </div> : (
                <section className="mt-4 border border-border bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
                        <div>
                            <h2 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-foreground">Sync error log</h2>
                            <p className="mt-1 text-[11px] text-muted-foreground">{data?.error_count ?? 0} failed runs across {data?.run_count ?? 0} total runs</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <select value={jobFilter} onChange={(event) => setJobFilter(event.target.value)} className="h-9 border border-border bg-card px-2 text-[11px] text-foreground">
                                <option value="all">All jobs</option><option value="prices">Price Sync</option><option value="stock">Stock Sync</option>
                            </select>
                            <select value={logLimit} onChange={(event) => setLogLimit(Number(event.target.value))} className="h-9 border border-border bg-card px-2 text-[11px] text-foreground">
                                <option value={25}>Latest 25</option><option value={100}>Latest 100</option><option value={200}>Latest 200</option>
                            </select>
                        </div>
                    </div>
                    {(data?.runs || []).filter((run) => run.status === 'error' && (jobFilter === 'all' || run.job === jobFilter)).length === 0 ? (
                        <p className="px-5 py-12 text-center text-[12px] text-muted-foreground">No error runs in the loaded history.</p>
                    ) : (data?.runs || []).filter((run) => run.status === 'error' && (jobFilter === 'all' || run.job === jobFilter)).map((run) => (
                        <div key={run.id} className="border-b border-border px-5 py-4 last:border-0">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                <StatusWord status={run.status} /><span className="text-[11px] uppercase tracking-[0.12em] text-foreground">{run.job}</span>
                                <span className="min-w-[200px] flex-1 text-[12px] text-destructive">{run.message || 'Sync reported an error.'}</span>
                                <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">{fmtTime(run.created_at)}</span>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-3 text-[10.5px] tabular-nums text-muted-foreground"><span>{run.errors || 0} item errors</span><span>{run.changed || 0} changed</span><span>{run.matched || 0} matched</span></div>
                            <ErrorDetails details={run.error_details} />
                        </div>
                    ))}
                    {(data?.runs || []).length >= logLimit && <p className="border-t border-border px-5 py-3 text-[11px] text-muted-foreground">Showing the latest {logLimit} runs; older errors may not be loaded.</p>}
                </section>
            )}
        </div>
    );
};

export default SyncPos;
