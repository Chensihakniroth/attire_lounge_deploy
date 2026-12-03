import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import axios from 'axios';
import ErrorBoundary from '../../common/ErrorBoundary.jsx';
import { LumaSpin } from '@/components/ui/luma-spin';
import Notice from '../../common/Notice';

const MICRO =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';
const ICON_BTN =
    'inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40';
const SOFT = 'shadow-[0_32px_64px_-40px_rgba(13,53,66,0.55)]';

const FILTERS = [
    { value: '', label: 'All' },
    { value: 'created', label: 'Created' },
    { value: 'updated', label: 'Updated' },
    { value: 'deleted', label: 'Deleted' },
];

/** An action is ink, not a colour chip. Only things that went wrong get tone. */
const actionTone = (action) => {
    if (action === 'deleted') return 'text-destructive';
    if (action === 'failed_login' || action === 'unauthorized_access_attempt')
        return 'text-destructive';
    if (action === 'created') return 'text-foreground';
    if (action === 'updated') return 'text-foreground';
    return 'text-muted-foreground';
};

const actionLabel = (action) => (action || 'unknown').replace(/_/g, ' ');

const modelName = (modelType) =>
    (modelType || '').split('\\').pop() || 'Record';

const shortTime = (iso) => {
    const d = new Date(iso);
    return {
        date: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
};

const Fact = ({ label, children, mono }) => (
    <div className="flex items-baseline justify-between gap-6 border-b border-border py-2 last:border-0">
        <span className={MICRO}>{label}</span>
        <span
            className={`text-right text-[12px] text-foreground ${mono ? 'tabular-nums' : ''}`}
        >
            {children}
        </span>
    </div>
);

const Changes = ({ changes }) => {
    const entries = changes ? Object.entries(changes) : [];
    if (!entries.length) return null;

    return (
        <section>
            <h3 className={`${MICRO} mb-2`}>Changes</h3>
            <div className="border border-border">
                {entries.map(([key, value]) => (
                    <div
                        key={key}
                        className="border-b border-border px-3 py-2.5 last:border-0"
                    >
                        <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                            {key.replace(/_/g, ' ')}
                        </p>
                        <p className="mt-1 flex flex-wrap items-baseline gap-2 text-[12px]">
                            <span className="text-muted-foreground line-through">
                                {value?.old === null || value?.old === undefined
                                    ? 'null'
                                    : String(value.old)}
                            </span>
                            <ChevronRight
                                size={11}
                                strokeWidth={1.5}
                                className="text-muted-foreground"
                            />
                            <span className="text-foreground">
                                {value?.new === null || value?.new === undefined
                                    ? 'null'
                                    : String(value.new)}
                            </span>
                        </p>
                    </div>
                ))}
            </div>
        </section>
    );
};

const AuditLog = () => {
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        total: 0,
    });
    const [filters, setFilters] = useState({ action: '', per_page: 20 });
    const [selectedActivity, setSelectedActivity] = useState(null);

    const fetchActivities = useCallback(
        async (page = 1) => {
            setLoading(true);
            try {
                const token =
                    localStorage.getItem('admin_token') ||
                    sessionStorage.getItem('admin_token');
                const response = await axios.get('/api/v1/admin/activities', {
                    params: {
                        page,
                        per_page: filters.per_page,
                        action: filters.action,
                    },
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (response.data.success) {
                    setActivities(response.data.data.data);
                    setPagination({
                        current_page: response.data.data.current_page,
                        last_page: response.data.data.last_page,
                        total: response.data.data.total,
                    });
                }
            } catch (error) {
                console.error('Error fetching audit logs:', error);
                // An empty audit trail must never be mistaken for a quiet day:
                // this is the one page that proves what happened.
                setLoadError(
                    error.response?.data?.message ||
                        'The audit trail did not load. Treat the list below as incomplete.'
                );
            } finally {
                setLoading(false);
            }
        },
        [filters]
    );

    useEffect(() => {
        fetchActivities();
    }, [fetchActivities]);

    useEffect(() => {
        if (!selectedActivity) return;
        const onKey = (e) => e.key === 'Escape' && setSelectedActivity(null);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [selectedActivity]);

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.last_page)
            fetchActivities(newPage);
    };

    const row = selectedActivity
        ? shortTime(selectedActivity.created_at)
        : null;

    return (
        <ErrorBoundary>
            <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
                <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p
                            className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                        >
                            System
                        </p>
                        <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                            Audit log
                        </h1>
                    </div>

                    {/* the filter is four words, not a dropdown with icons */}
                    <div className="flex items-center gap-px border border-border bg-border">
                        {FILTERS.map((f) => {
                            const active = filters.action === f.value;
                            return (
                                <button
                                    key={f.value || 'all'}
                                    type="button"
                                    onClick={() =>
                                        setFilters({
                                            ...filters,
                                            action: f.value,
                                        })
                                    }
                                    className={`h-9 px-3.5 text-[11px] uppercase tracking-[0.14em] transition-colors duration-150 ${
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-card text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {f.label}
                                </button>
                            );
                        })}
                    </div>
                </header>

                {loadError && (
                    <Notice
                        tone="error"
                        className="mt-5"
                        onRetry={() => {
                            setLoadError('');
                            fetchActivities();
                        }}
                        retryLabel="Reload"
                    >
                        {loadError}
                    </Notice>
                )}

                <section className="mt-5 border border-border bg-card">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-border">
                                    {[
                                        'User',
                                        'Action',
                                        'Detail',
                                        'Address',
                                        'Time',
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
                                    />
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="py-24">
                                            <div className="flex justify-center">
                                                <LumaSpin size="lg" />
                                            </div>
                                        </td>
                                    </tr>
                                ) : activities.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-16 text-center text-[12px] text-muted-foreground"
                                        >
                                            Nothing recorded
                                        </td>
                                    </tr>
                                ) : (
                                    activities.map((activity) => {
                                        const t = shortTime(
                                            activity.created_at
                                        );
                                        return (
                                            <tr
                                                key={activity.id}
                                                className="border-b border-border last:border-0"
                                            >
                                                <td className="px-4 py-3">
                                                    <p className="text-[12.5px] text-foreground">
                                                        {activity.user?.name ||
                                                            'System'}
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground">
                                                        {activity.user?.email ||
                                                            'automated'}
                                                    </p>
                                                </td>
                                                <td
                                                    className={`px-4 py-3 text-[12px] capitalize ${actionTone(activity.action)}`}
                                                >
                                                    {actionLabel(
                                                        activity.action
                                                    )}
                                                </td>
                                                <td className="max-w-[380px] px-4 py-3">
                                                    <p className="truncate text-[12px] text-muted-foreground">
                                                        {activity.details}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-[11.5px] tabular-nums text-muted-foreground">
                                                    {activity.ip_address}
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap text-[11.5px] tabular-nums text-muted-foreground">
                                                    {t.date}
                                                    <span className="ml-2 text-foreground">
                                                        {t.time}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <button
                                                        type="button"
                                                        title="Open record"
                                                        onClick={() =>
                                                            setSelectedActivity(
                                                                activity
                                                            )
                                                        }
                                                        className={ICON_BTN}
                                                    >
                                                        <ChevronRight
                                                            size={13}
                                                            strokeWidth={1.5}
                                                        />
                                                    </button>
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
                                ? `${activities.length} of ${pagination.total}`
                                : 'Nothing to show'}
                        </p>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                title="Previous page"
                                onClick={() =>
                                    handlePageChange(
                                        pagination.current_page - 1
                                    )
                                }
                                disabled={pagination.current_page === 1}
                                className={ICON_BTN}
                            >
                                <ChevronLeft size={14} strokeWidth={1.5} />
                            </button>
                            <span className="px-1 text-[11px] tabular-nums text-muted-foreground">
                                {pagination.current_page} /{' '}
                                {pagination.last_page}
                            </span>
                            <button
                                type="button"
                                title="Next page"
                                onClick={() =>
                                    handlePageChange(
                                        pagination.current_page + 1
                                    )
                                }
                                disabled={
                                    pagination.current_page ===
                                    pagination.last_page
                                }
                                className={ICON_BTN}
                            >
                                <ChevronRight size={14} strokeWidth={1.5} />
                            </button>
                        </div>
                    </footer>
                </section>
            </div>

            {/* the record */}
            {selectedActivity && (
                <div className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6">
                    <div
                        className="fixed inset-0 bg-[#0d3542]/40"
                        onClick={() => setSelectedActivity(null)}
                        aria-hidden="true"
                    />

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Activity record"
                        className={`relative z-10 w-full max-w-[680px] border border-border bg-card ${SOFT}`}
                    >
                        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
                            <div>
                                <p className={MICRO}>
                                    Record #{selectedActivity.id}
                                </p>
                                <p
                                    className={`mt-1.5 text-[15px] capitalize ${actionTone(selectedActivity.action)}`}
                                >
                                    {actionLabel(selectedActivity.action)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedActivity(null)}
                                title="Close"
                                className={ICON_BTN}
                            >
                                <X size={14} strokeWidth={1.5} />
                            </button>
                        </header>

                        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
                            <section className="mb-4">
                                <h3 className={`${MICRO} mb-2`}>
                                    Performed by
                                </h3>
                                <div className="border border-border px-3 py-2.5">
                                    <p className="text-[12.5px] text-foreground">
                                        {selectedActivity.user?.name ||
                                            'System'}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                        {selectedActivity.user?.email ||
                                            'automated'}
                                    </p>
                                </div>
                            </section>

                            <section className="mb-4">
                                <h3 className={`${MICRO} mb-2`}>Context</h3>
                                <div className="border border-border px-3 py-1">
                                    <Fact label="Model">
                                        {modelName(selectedActivity.model_type)}
                                    </Fact>
                                    <Fact label="Object" mono>
                                        #{selectedActivity.model_id}
                                    </Fact>
                                    <Fact label="Time" mono>
                                        {row.date} {row.time}
                                    </Fact>
                                    <Fact label="Address" mono>
                                        {selectedActivity.ip_address}
                                    </Fact>
                                </div>
                            </section>

                            {selectedActivity.details && (
                                <section className="mb-4">
                                    <h3 className={`${MICRO} mb-2`}>Detail</h3>
                                    <p className="border-l-2 border-border pl-3 text-[12.5px] leading-[1.6] text-foreground">
                                        {selectedActivity.details}
                                    </p>
                                </section>
                            )}

                            <Changes changes={selectedActivity.changes} />

                            {selectedActivity.user_agent && (
                                <section className="mt-4">
                                    <h3 className={`${MICRO} mb-2`}>
                                        User agent
                                    </h3>
                                    <p className="text-[11px] leading-[1.5] break-all text-muted-foreground">
                                        {selectedActivity.user_agent}
                                    </p>
                                </section>
                            )}
                        </div>

                        <footer className="flex items-center justify-end border-t border-border px-5 py-3">
                            <button
                                type="button"
                                onClick={() => setSelectedActivity(null)}
                                className="inline-flex h-9 items-center bg-primary px-5 text-[12.5px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
                            >
                                Close
                            </button>
                        </footer>
                    </div>
                </div>
            )}
        </ErrorBoundary>
    );
};

export default AuditLog;
