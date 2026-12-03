import React, { useState, useEffect, useCallback } from 'react';
import {
    Search,
    Trash2,
    ChevronLeft,
    ChevronRight,
    Download,
    Mail,
} from 'lucide-react';
import axios from 'axios';
import { LumaSpin } from '@/components/ui/luma-spin';
import ErrorBoundary from '../../common/ErrorBoundary.jsx';
import { useConfirm } from '@/components/ui/confirm-dialog';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const ICON_BTN =
    'inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40';

const authHeaders = () => ({
    Authorization: `Bearer ${
        localStorage.getItem('admin_token') ||
        sessionStorage.getItem('admin_token')
    }`,
});

const NewsletterManager = () => {
    const [subscribers, setSubscribers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        total: 0,
    });
    const [deleting, setDeleting] = useState(null);
    const [notice, setNotice] = useState(null);
    const { confirm } = useConfirm();

    const fetchSubscribers = useCallback(
        async (page = 1) => {
            setLoading(true);
            try {
                const response = await axios.get(
                    '/api/v1/admin/newsletter-subscriptions',
                    {
                        params: { page, search },
                        headers: authHeaders(),
                    }
                );

                if (response.data.success) {
                    setSubscribers(response.data.data.data);
                    setPagination({
                        current_page: response.data.data.current_page,
                        last_page: response.data.data.last_page,
                        total: response.data.data.total,
                    });
                }
            } catch (error) {
                console.error('Error fetching subscribers:', error);
                setNotice('Could not load the subscriber list.');
            } finally {
                setLoading(false);
            }
        },
        [search]
    );

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchSubscribers();
        }, 500);
        return () => clearTimeout(timer);
    }, [fetchSubscribers]);

    useEffect(() => {
        const timer = setTimeout(() => setSearch(searchInput), 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    const handleDelete = async (id, phone) => {
        const ok = await confirm({
            title: `Remove ${phone}?`,
            message:
                'They stop receiving the SMS newsletter. This cannot be undone.',
            confirmLabel: 'Remove',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;

        setDeleting(id);
        try {
            await axios.delete(`/api/v1/admin/newsletter-subscriptions/${id}`, {
                headers: authHeaders(),
            });
            fetchSubscribers(pagination.current_page);
        } catch (error) {
            console.error('Error deleting subscriber:', error);
            setNotice('Could not remove that subscriber.');
        } finally {
            setDeleting(null);
        }
    };

    const handleExport = () => {
        const headers = ['Phone Number', 'Subscribed At'];
        const csvContent = [
            headers.join(','),
            ...subscribers.map(
                (sub) =>
                    `"${sub.phone_number}","${new Date(sub.created_at).toLocaleString()}"`
            ),
        ].join('\n');

        const blob = new Blob([csvContent], {
            type: 'text/csv;charset=utf-8;',
        });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute(
            'download',
            `subscribers_${new Date().toISOString().split('T')[0]}.csv`
        );
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <ErrorBoundary>
            <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
                <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p
                            className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                        >
                            Clients
                        </p>
                        <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                            Newsletter
                        </h1>
                        <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                            {pagination.total} subscribers · SMS
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleExport}
                        className="inline-flex h-10 items-center gap-2 self-start border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground sm:self-auto"
                    >
                        <Download size={13} strokeWidth={1.6} />
                        Export CSV
                    </button>
                </header>

                <div className="mt-4 space-y-4">
                    {notice && (
                        <p className="border-l-2 border-l-primary bg-secondary px-4 py-3 text-[12.5px] text-foreground">
                            {notice}
                        </p>
                    )}

                    <section className="flex items-center gap-2 border border-border bg-card p-2">
                        <div className="relative flex-1">
                            <Search
                                size={13}
                                strokeWidth={1.6}
                                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                            />
                            <input
                                type="text"
                                placeholder="Search a phone number"
                                value={searchInput}
                                onChange={(e) => setSearchInput(e.target.value)}
                                className="h-[46px] w-full border border-border bg-secondary pl-9 pr-3 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40"
                            />
                        </div>
                    </section>

                    <section className="border border-border bg-card">
                        <div className="hidden items-center gap-4 border-b border-border px-4 py-2 sm:flex">
                            <div className={`${MICRO} flex-1`}>Number</div>
                            <div className={`${MICRO} w-24`}>Channel</div>
                            <div className={`${MICRO} w-24`}>Status</div>
                            <div className={`${MICRO} w-40`}>Joined</div>
                            <div className={`${MICRO} w-8 text-right`} />
                        </div>

                        {loading ? (
                            <div className="flex justify-center py-24">
                                <LumaSpin size="lg" />
                            </div>
                        ) : subscribers.length === 0 ? (
                            <div className="px-6 py-16 text-center">
                                <Mail
                                    size={18}
                                    strokeWidth={1.4}
                                    className="mx-auto text-muted-foreground/60"
                                />
                                <p className="mt-3 text-[13px] text-foreground">
                                    {search
                                        ? 'No number matches that'
                                        : 'No subscribers yet'}
                                </p>
                                <p className="mt-1 text-[12px] text-muted-foreground">
                                    {search
                                        ? 'Try a shorter search.'
                                        : 'Numbers collected on the storefront land here.'}
                                </p>
                            </div>
                        ) : (
                            <div>
                                {subscribers.map((sub) => (
                                    <div
                                        key={sub.id}
                                        className="flex flex-wrap items-center gap-4 border-b border-border px-4 py-3 last:border-0 hover:bg-secondary/50"
                                    >
                                        <p className="min-w-0 flex-1 font-mono text-[13px] tabular-nums text-foreground">
                                            {sub.phone_number}
                                        </p>

                                        <p className="w-24 shrink-0 text-[11.5px] text-muted-foreground">
                                            SMS
                                        </p>

                                        <div className="flex w-24 shrink-0 items-center gap-1.5">
                                            <span className="h-1.5 w-1.5 bg-primary" />
                                            <span className={MICRO}>
                                                Active
                                            </span>
                                        </div>

                                        <div className="w-40 shrink-0">
                                            <p className="text-[12px] tabular-nums text-foreground">
                                                {new Date(
                                                    sub.created_at
                                                ).toLocaleDateString()}
                                            </p>
                                            <p className="mt-0.5 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                                                {new Date(
                                                    sub.created_at
                                                ).toLocaleTimeString()}
                                            </p>
                                        </div>

                                        <div className="flex w-8 shrink-0 justify-end">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDelete(
                                                        sub.id,
                                                        sub.phone_number
                                                    )
                                                }
                                                disabled={deleting === sub.id}
                                                title="Remove subscriber"
                                                aria-label={`Remove ${sub.phone_number}`}
                                                className={`${ICON_BTN} hover:border-destructive/40 hover:text-destructive`}
                                            >
                                                <Trash2
                                                    size={12}
                                                    strokeWidth={1.6}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {pagination.last_page > 1 && (
                        <div className="flex items-center justify-between gap-3">
                            <p className="text-[11px] tabular-nums text-muted-foreground">
                                Page {pagination.current_page} of{' '}
                                {pagination.last_page} · {subscribers.length}{' '}
                                shown
                            </p>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    title="Previous page"
                                    onClick={() =>
                                        fetchSubscribers(
                                            pagination.current_page - 1
                                        )
                                    }
                                    disabled={pagination.current_page === 1}
                                    className={ICON_BTN}
                                >
                                    <ChevronLeft size={13} strokeWidth={1.6} />
                                </button>
                                <button
                                    type="button"
                                    title="Next page"
                                    onClick={() =>
                                        fetchSubscribers(
                                            pagination.current_page + 1
                                        )
                                    }
                                    disabled={
                                        pagination.current_page ===
                                        pagination.last_page
                                    }
                                    className={ICON_BTN}
                                >
                                    <ChevronRight size={13} strokeWidth={1.6} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </ErrorBoundary>
    );
};

export default NewsletterManager;
