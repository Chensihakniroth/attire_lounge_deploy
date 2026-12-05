import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import axios from 'axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useAdmin } from './AdminContext';
import Notice from '../../common/Notice';

const MICRO =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';
const FIELD =
    'w-full border border-border bg-card px-2.5 py-1.5 text-[12px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40';
const ICON_BTN =
    'relative inline-flex h-7 w-7 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[""] hover:border-foreground/30 hover:text-foreground';
const BTN =
    'inline-flex h-7 items-center border border-border px-2.5 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';

const TABS = [
    { id: 'products', label: 'Products' },
    { id: 'collections', label: 'Collections' },
];

const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'missing', label: 'Missing' },
    { id: 'long', label: 'Too long' },
    { id: 'short', label: 'Thin' },
];

const TITLE_LIMIT = 60;
const DESC_LIMIT = 160;

const Counter = ({ value, limit }) => {
    const over = (value || '').length > limit;
    return (
        <span
            className={`text-[10px] tabular-nums ${over ? 'text-destructive' : 'text-muted-foreground'}`}
        >
            {(value || '').length}/{limit}
        </span>
    );
};

const SEOManager = () => {
    const { collections, fetchCollections, activeOutlet } = useAdmin();
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('products');
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [editId, setEditId] = useState(null);
    const [editData, setEditData] = useState({
        meta_title: '',
        meta_description: '',
    });
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(null);
    const [saveError, setSaveError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 15;

    const { data: products = [], isLoading: productsLoading } = useQuery({
        queryKey: ['seo-products', activeOutlet],
        queryFn: async () => {
            const { data } = await axios.get('/api/v1/products', {
                params: { per_page: 1000, include_hidden: true },
                headers: { 'X-Active-Outlet': activeOutlet },
            });
            return data.data;
        },
        staleTime: 2 * 60 * 1000,
    });

    const refreshProducts = useCallback(() => {
        queryClient.invalidateQueries({
            queryKey: ['seo-products', activeOutlet],
        });
    }, [queryClient, activeOutlet]);

    const loading = productsLoading;
    const items = activeTab === 'products' ? products : collections;

    const seoStats = useMemo(() => {
        const total = items.length;
        const missing = items.filter(
            (i) => !i.meta_title?.trim() || !i.meta_description?.trim()
        ).length;
        const tooLong = items.filter(
            (i) =>
                (i.meta_title?.length || 0) > TITLE_LIMIT ||
                (i.meta_description?.length || 0) > DESC_LIMIT
        ).length;
        const ready = items.filter(
            (i) =>
                i.meta_title?.trim() &&
                i.meta_description?.trim() &&
                (i.meta_title?.length || 0) <= TITLE_LIMIT &&
                (i.meta_description?.length || 0) <= DESC_LIMIT
        ).length;
        return {
            total,
            missing,
            tooLong,
            ready,
            completion: total ? Math.round((ready / total) * 100) : 0,
        };
    }, [items]);

    const filterCounts = useMemo(
        () => ({
            all: items.length,
            missing: items.filter(
                (i) => !i.meta_title?.trim() || !i.meta_description?.trim()
            ).length,
            long: items.filter(
                (i) =>
                    (i.meta_title?.length || 0) > TITLE_LIMIT ||
                    (i.meta_description?.length || 0) > DESC_LIMIT
            ).length,
            short: items.filter(
                (i) =>
                    (i.meta_title?.length || 0) < 30 ||
                    (i.meta_description?.length || 0) < 70
            ).length,
        }),
        [items]
    );

    const filteredItems = items.filter((item) => {
        const matchesSearch =
            item.name?.toLowerCase().includes(search.toLowerCase()) ||
            (item.slug &&
                item.slug.toLowerCase().includes(search.toLowerCase()));
        if (!matchesSearch) return false;

        if (filter === 'missing')
            return !item.meta_title || !item.meta_description;
        if (filter === 'long')
            return (
                (item.meta_title?.length || 0) > TITLE_LIMIT ||
                (item.meta_description?.length || 0) > DESC_LIMIT
            );
        if (filter === 'short')
            return (
                (item.meta_title?.length || 0) < 30 ||
                (item.meta_description?.length || 0) < 70
            );
        return true;
    });

    useEffect(() => {
        setCurrentPage(1);
    }, [search, filter, activeTab]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredItems.length / ITEMS_PER_PAGE)
    );
    const paginatedItems = filteredItems.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const startEditing = (item) => {
        setEditId(item.id);
        setEditData({
            meta_title: item.meta_title || '',
            meta_description: item.meta_description || '',
        });
    };

    const saveEdit = async (id) => {
        setSaving(true);
        setSaveError(null);
        try {
            const url =
                activeTab === 'products'
                    ? `/api/v1/admin/products/${id}`
                    : `/api/v1/admin/collections/${id}`;
            const res = await axios.put(url, editData);
            if (!res.data?.success)
                throw new Error('The server did not confirm the save.');
            setSuccess(id);
            setTimeout(() => setSuccess(null), 3000);
            activeTab === 'products' ? refreshProducts() : fetchCollections();
            setEditId(null);
        } catch (err) {
            console.error('Failed to save SEO:', err);
            // A silent failure here is the worst kind: the field closes and the
            // operator believes the search snippet is saved.
            setSaveError(
                err.response?.data?.message ||
                    err.message ||
                    'That did not save. Try again in a moment.'
            );
        } finally {
            setSaving(false);
        }
    };

    const previewHref = (item) =>
        activeTab === 'products'
            ? `/product/${item.slug}`
            : `/products/${item.slug}`;

    const figures = [
        { label: 'Ready', value: seoStats.ready },
        {
            label: 'Missing',
            value: seoStats.missing,
            tone: seoStats.missing > 0 ? 'text-destructive' : 'text-foreground',
        },
        { label: 'Too long', value: seoStats.tooLong },
        { label: 'Complete', value: `${seoStats.completion}%` },
    ];

    return (
        <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
            <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Storefront
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Search
                    </h1>
                    <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                        {seoStats.total} {activeTab} · {seoStats.ready} ready
                    </p>
                </div>

                <div className="flex items-center gap-px border border-border bg-border">
                    {TABS.map((tab) => {
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`h-9 px-4 text-[11px] uppercase tracking-[0.14em] transition-colors duration-150 ${
                                    active
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-card text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </header>

            <div className="mt-4 space-y-4">
                {saveError && (
                    <Notice
                        tone="error"
                        onRetry={() => setSaveError(null)}
                        retryLabel="Dismiss"
                    >
                        {saveError}
                    </Notice>
                )}

                <section className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
                    {figures.map((f) => (
                        <div key={f.label} className="bg-card px-4 py-3.5">
                            <p className={MICRO}>{f.label}</p>
                            <p
                                className={`mt-1.5 text-[18px] leading-none tabular-nums ${f.tone || 'text-foreground'}`}
                            >
                                {f.value}
                            </p>
                        </div>
                    ))}
                </section>

                <section className="flex flex-col gap-2 border border-border bg-card p-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Name or slug"
                            className="h-9 w-full border-0 bg-transparent px-2 text-[12.5px] text-foreground outline-none placeholder:text-muted-foreground"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-px border border-border bg-border">
                        {FILTERS.map((f) => {
                            const active = filter === f.id;
                            return (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setFilter(f.id)}
                                    className={`h-8 px-3 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-card text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {f.label}
                                    <span
                                        className={`ml-1.5 tabular-nums ${active ? 'text-primary-foreground/70' : 'text-muted-foreground/70'}`}
                                    >
                                        {filterCounts[f.id]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section className="border border-border bg-card">
                    {loading ? (
                        <div className="flex justify-center py-24">
                            <LumaSpin size="lg" />
                        </div>
                    ) : paginatedItems.length === 0 ? (
                        <p className="px-4 py-16 text-center text-[12px] text-muted-foreground">
                            Nothing matches that
                        </p>
                    ) : (
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-border">
                                    <th
                                        className={`${MICRO} w-[240px] px-4 py-2.5 text-left font-medium`}
                                    >
                                        Item
                                    </th>
                                    <th
                                        className={`${MICRO} px-4 py-2.5 text-left font-medium`}
                                    >
                                        Title
                                    </th>
                                    <th
                                        className={`${MICRO} px-4 py-2.5 text-left font-medium`}
                                    >
                                        Description
                                    </th>
                                    <th
                                        className={`${MICRO} px-4 py-2.5 text-right font-medium`}
                                    />
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedItems.map((item) => {
                                    const editing = editId === item.id;
                                    return (
                                        <tr
                                            key={item.id}
                                            className="border-b border-border align-top last:border-0"
                                        >
                                            <td className="px-4 py-3">
                                                <p className="text-[12.5px] text-foreground">
                                                    {item.name}
                                                </p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {item.slug}
                                                </p>
                                            </td>

                                            <td className="px-4 py-3">
                                                {editing ? (
                                                    <div className="space-y-1">
                                                        <input
                                                            value={
                                                                editData.meta_title
                                                            }
                                                            onChange={(e) =>
                                                                setEditData({
                                                                    ...editData,
                                                                    meta_title:
                                                                        e.target
                                                                            .value,
                                                                })
                                                            }
                                                            className={FIELD}
                                                            placeholder="Meta title"
                                                        />
                                                        <Counter
                                                            value={
                                                                editData.meta_title
                                                            }
                                                            limit={TITLE_LIMIT}
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="space-y-0.5">
                                                        {item.meta_title ? (
                                                            <p className="text-[12px] text-foreground">
                                                                {
                                                                    item.meta_title
                                                                }
                                                            </p>
                                                        ) : (
                                                            <p className="text-[12px] text-destructive">
                                                                Missing
                                                            </p>
                                                        )}
                                                        <Counter
                                                            value={
                                                                item.meta_title
                                                            }
                                                            limit={TITLE_LIMIT}
                                                        />
                                                    </div>
                                                )}
                                            </td>

                                            <td className="px-4 py-3">
                                                {editing ? (
                                                    <div className="space-y-1">
                                                        <textarea
                                                            rows={3}
                                                            value={
                                                                editData.meta_description
                                                            }
                                                            onChange={(e) =>
                                                                setEditData({
                                                                    ...editData,
                                                                    meta_description:
                                                                        e.target
                                                                            .value,
                                                                })
                                                            }
                                                            className={`${FIELD} resize-y leading-[1.5]`}
                                                            placeholder="Meta description"
                                                        />
                                                        <Counter
                                                            value={
                                                                editData.meta_description
                                                            }
                                                            limit={DESC_LIMIT}
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="space-y-0.5">
                                                        {item.meta_description ? (
                                                            <p className="line-clamp-2 max-w-[520px] text-[12px] leading-[1.5] text-muted-foreground">
                                                                {
                                                                    item.meta_description
                                                                }
                                                            </p>
                                                        ) : (
                                                            <p className="text-[12px] text-destructive">
                                                                Missing
                                                            </p>
                                                        )}
                                                        <Counter
                                                            value={
                                                                item.meta_description
                                                            }
                                                            limit={DESC_LIMIT}
                                                        />
                                                    </div>
                                                )}
                                            </td>

                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    {success === item.id && (
                                                        <span className="mr-1 text-[11px] text-foreground">
                                                            Saved
                                                        </span>
                                                    )}
                                                    <a
                                                        href={previewHref(item)}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        title="Open on the storefront"
                                                        className={ICON_BTN}
                                                    >
                                                        <ExternalLink
                                                            size={12}
                                                            strokeWidth={1.5}
                                                        />
                                                    </a>

                                                    {editing ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setEditId(
                                                                        null
                                                                    )
                                                                }
                                                                title="Cancel"
                                                                className={
                                                                    ICON_BTN
                                                                }
                                                            >
                                                                <X
                                                                    size={12}
                                                                    strokeWidth={
                                                                        1.5
                                                                    }
                                                                />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    saving
                                                                }
                                                                onClick={() =>
                                                                    saveEdit(
                                                                        item.id
                                                                    )
                                                                }
                                                                className="inline-flex h-7 items-center bg-primary px-3 text-[11px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-60"
                                                            >
                                                                {saving &&
                                                                editId ===
                                                                    item.id
                                                                    ? 'Saving'
                                                                    : 'Save'}
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                startEditing(
                                                                    item
                                                                )
                                                            }
                                                            className={BTN}
                                                        >
                                                            Edit
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}

                    <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5">
                        <p className="text-[11px] tabular-nums text-muted-foreground">
                            {filteredItems.length
                                ? `${(currentPage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(
                                      currentPage * ITEMS_PER_PAGE,
                                      filteredItems.length
                                  )} of ${filteredItems.length}`
                                : 'Nothing to show'}
                        </p>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                title="Previous page"
                                disabled={currentPage <= 1}
                                onClick={() =>
                                    setCurrentPage((p) => Math.max(1, p - 1))
                                }
                                className={`${ICON_BTN} h-8 w-8 disabled:pointer-events-none disabled:opacity-40`}
                            >
                                <ChevronLeft size={13} strokeWidth={1.5} />
                            </button>
                            <span className="px-1 text-[11px] tabular-nums text-muted-foreground">
                                {currentPage} / {totalPages}
                            </span>
                            <button
                                type="button"
                                title="Next page"
                                disabled={currentPage >= totalPages}
                                onClick={() =>
                                    setCurrentPage((p) =>
                                        Math.min(totalPages, p + 1)
                                    )
                                }
                                className={`${ICON_BTN} h-8 w-8 disabled:pointer-events-none disabled:opacity-40`}
                            >
                                <ChevronRight size={13} strokeWidth={1.5} />
                            </button>
                        </div>
                    </footer>
                </section>
            </div>
        </div>
    );
};

export default SEOManager;
