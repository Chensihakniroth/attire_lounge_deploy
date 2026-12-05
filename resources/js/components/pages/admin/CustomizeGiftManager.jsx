import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Gift,
    CheckCircle,
    XCircle,
    Trash2,
    ChevronDown,
    Plus,
    X,
    Search,
    RefreshCw,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import OptimizedImage from '../../common/OptimizedImage.jsx';
import ModernModal from '../../common/ModernModal.jsx';
import { useConfirm } from '@/components/ui/confirm-dialog';
import Notice from '../../common/Notice';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const ICON_BTN =
    'relative inline-flex h-7 w-7 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[""] hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40';

const STATUS_TONE = {
    Pending: { dot: 'bg-muted-foreground', label: 'Pending' },
    Completed: { dot: 'bg-primary', label: 'Completed' },
    Cancelled: { dot: 'bg-destructive', label: 'Cancelled' },
};

const FILTERS = ['All', 'Pending', 'Completed', 'Cancelled'];

/* ------------------------------------------------------------------ */
/*  Product picker                                                     */
/* ------------------------------------------------------------------ */
const ProductPickerModal = ({ isOpen, onClose, onSelect, existingIds }) => {
    const [search, setSearch] = useState('');
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchFailed, setSearchFailed] = useState(false);

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        try {
            const { data } = await axios.get('/api/v1/products', {
                params: { per_page: 100, include_hidden: true, search },
            });
            setProducts(data.data || []);
            setSearchFailed(false);
        } catch {
            // Stale results under a new search term are worse than none: the
            // operator would pick a piece that does not match what they typed.
            setSearchFailed(true);
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => {
        if (isOpen) fetchProducts();
    }, [isOpen, fetchProducts]);

    const filtered = useMemo(() => {
        if (!existingIds?.length) return products;
        return products.filter((p) => !existingIds.includes(p.id));
    }, [products, existingIds]);

    return (
        <ModernModal
            isOpen={isOpen}
            onClose={onClose}
            title="Add a product"
            maxWidth="max-w-[520px]"
        >
            <div className="bg-card p-6">
                <div className="relative">
                    <Search
                        size={13}
                        strokeWidth={1.6}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                        type="text"
                        placeholder="Search the catalogue"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-[46px] w-full border border-border bg-secondary pl-9 pr-3 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40"
                    />
                </div>

                {searchFailed && (
                    <Notice tone="error" className="mt-3">
                        The catalogue did not answer. The list below may not
                        match what you typed.
                    </Notice>
                )}

                <div className="mt-3 max-h-[52vh] overflow-y-auto border border-border">
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <LumaSpin size="md" />
                        </div>
                    ) : filtered.length === 0 ? (
                        <p className="px-4 py-12 text-center text-[12.5px] text-muted-foreground">
                            Nothing left to add.
                        </p>
                    ) : (
                        filtered.map((product) => (
                            <button
                                key={product.id}
                                type="button"
                                onClick={() => onSelect(product)}
                                className="flex w-full items-center gap-3 border-b border-border px-3 py-2.5 text-left last:border-0 hover:bg-secondary"
                            >
                                <span className="h-10 w-10 shrink-0 overflow-hidden border border-border bg-secondary">
                                    {product.images?.[0] ? (
                                        <OptimizedImage
                                            src={product.images[0]}
                                            alt={product.name}
                                            containerClassName="h-full w-full"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <span className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                            <Gift size={13} strokeWidth={1.5} />
                                        </span>
                                    )}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[12.5px] text-foreground">
                                        {product.name}
                                    </span>
                                    <span className="block font-mono text-[10.5px] text-muted-foreground">
                                        ${product.price}
                                    </span>
                                </span>
                                <Plus
                                    size={13}
                                    strokeWidth={1.8}
                                    className="shrink-0 text-muted-foreground"
                                />
                            </button>
                        ))
                    )}
                </div>
            </div>
        </ModernModal>
    );
};

/* ------------------------------------------------------------------ */
/*  Request card                                                       */
/* ------------------------------------------------------------------ */
const GiftRequestCard = ({ request, onUpdate, onDelete, onRefresh, flash }) => {
    const [isUpdating, setIsUpdating] = useState(false);
    const [showPicker, setShowPicker] = useState(false);

    const handleUpdate = async (status) => {
        setIsUpdating(true);
        try {
            await onUpdate(request.id, status);
        } finally {
            setIsUpdating(false);
        }
    };

    const handleAddItem = async (product) => {
        try {
            await axios.post(
                `/api/v1/admin/gift-requests/${request.id}/items`,
                {
                    product_id: product.id,
                }
            );
            onRefresh();
            setShowPicker(false);
            flash('Product added to the request.');
        } catch (err) {
            flash(
                err.response?.data?.message || 'Could not add that product.',
                true
            );
        }
    };

    const handleRemoveItem = async (productId) => {
        try {
            await axios.delete(
                `/api/v1/admin/gift-requests/${request.id}/items`,
                {
                    data: { product_id: productId },
                }
            );
            onRefresh();
            flash('Product removed.');
        } catch {
            flash('Could not remove that product.', true);
        }
    };

    const tone = STATUS_TONE[request.status] || STATUS_TONE.Pending;
    const selectedItems = request.selected_items || [];

    return (
        <>
            <article className="flex flex-col border border-border bg-card">
                <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
                    <div className="min-w-0">
                        <h3 className="truncate text-[13.5px] text-foreground">
                            {request.recipient_title}. {request.recipient_name}
                        </h3>
                        <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                            {new Date(request.created_at).toLocaleDateString()}
                        </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5">
                        <span className={`h-1.5 w-1.5 ${tone.dot}`} />
                        <span className={MICRO}>{tone.label}</span>
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-px border-b border-border bg-border">
                    <div className="bg-card px-4 py-3">
                        <p className={MICRO}>Sender</p>
                        <p className="mt-1 text-[12.5px] text-foreground">
                            {request.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                            {request.phone}
                        </p>
                    </div>
                    <div className="bg-card px-4 py-3">
                        <p className={MICRO}>Recipient</p>
                        <p className="mt-1 text-[12.5px] text-foreground">
                            {request.recipient_title}. {request.recipient_name}
                        </p>
                        {request.recipient_phone && (
                            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                                {request.recipient_phone}
                            </p>
                        )}
                    </div>
                </div>

                <div className="px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                        <p className={MICRO}>
                            Items
                            <span className="ml-1.5 tabular-nums">
                                {selectedItems.length}
                            </span>
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowPicker(true)}
                            className="inline-flex h-7 items-center gap-1.5 border border-border px-2.5 text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                        >
                            <Plus size={11} strokeWidth={1.8} />
                            Add product
                        </button>
                    </div>

                    {selectedItems.length > 0 ? (
                        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                            {selectedItems.map((item, index) => (
                                <div
                                    key={index}
                                    className="relative w-14 shrink-0"
                                >
                                    <div className="h-14 w-14 overflow-hidden border border-border bg-secondary">
                                        {item.image ? (
                                            <OptimizedImage
                                                src={item.image}
                                                alt={item.name}
                                                containerClassName="h-full w-full"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                                                <Gift
                                                    size={12}
                                                    strokeWidth={1.5}
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleRemoveItem(item.id)
                                        }
                                        title={`Remove ${item.name}`}
                                        aria-label={`Remove ${item.name}`}
                                        className="absolute -right-1 -top-1 inline-flex h-4 w-4 items-center justify-center border border-border bg-card text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive"
                                    >
                                        <X size={8} strokeWidth={2} />
                                    </button>
                                    <p className="mt-1 w-14 truncate text-[10px] text-muted-foreground">
                                        {item.name}
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-2 text-[11.5px] text-muted-foreground">
                            Nothing picked yet.
                        </p>
                    )}
                </div>

                {request.preferences && (
                    <div className="border-t border-border px-4 py-3">
                        <p className={MICRO}>Notes</p>
                        <p className="mt-1 text-[12px] leading-[1.6] text-muted-foreground">
                            {request.preferences}
                        </p>
                    </div>
                )}

                <div className="mt-auto flex items-center justify-end gap-2 border-t border-border px-4 py-2.5">
                    {request.status === 'Pending' && (
                        <>
                            <button
                                type="button"
                                onClick={() => handleUpdate('Completed')}
                                disabled={isUpdating}
                                className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                            >
                                {isUpdating ? (
                                    <RefreshCw
                                        size={11}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <CheckCircle size={11} strokeWidth={1.6} />
                                )}
                                Complete
                            </button>
                            <button
                                type="button"
                                onClick={() => handleUpdate('Cancelled')}
                                disabled={isUpdating}
                                className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                            >
                                <XCircle size={11} strokeWidth={1.6} />
                                Cancel
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        onClick={() => onDelete(request.id)}
                        title="Delete request"
                        aria-label="Delete request"
                        className={`${ICON_BTN} hover:border-destructive/40 hover:text-destructive`}
                    >
                        <Trash2 size={12} strokeWidth={1.6} />
                    </button>
                </div>
            </article>

            <ProductPickerModal
                isOpen={showPicker}
                onClose={() => setShowPicker(false)}
                onSelect={handleAddItem}
                existingIds={selectedItems.map((i) => i.id)}
            />
        </>
    );
};

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
const CustomizeGiftManager = () => {
    const [giftPage, setGiftPage] = useState(1);
    const [filter, setFilter] = useState('All');
    const [notice, setNotice] = useState(null);
    const [noticeIsError, setNoticeIsError] = useState(false);
    const queryClient = useQueryClient();
    const { confirm } = useConfirm();

    const flash = (message, isError = false) => {
        setNotice(message);
        setNoticeIsError(isError);
        setTimeout(() => {
            setNotice((current) => (current === message ? null : current));
            setNoticeIsError(false);
        }, 4000);
    };

    const { data: giftRequestsData, isLoading: giftRequestsLoading } = useQuery(
        {
            queryKey: ['admin-gift-requests', giftPage],
            queryFn: async () => {
                const { data } = await axios.get(
                    `/api/v1/gift-requests?page=${giftPage}`
                );
                return data;
            },
            staleTime: 60 * 1000,
        }
    );

    const giftRequests =
        giftRequestsData?.data ||
        (Array.isArray(giftRequestsData) ? giftRequestsData : []);
    const giftRequestsPagination = {
        currentPage: giftRequestsData?.current_page || 1,
        lastPage: giftRequestsData?.last_page || 1,
        total: giftRequestsData?.total || 0,
    };

    const updateGiftRequestStatus = async (id, status) => {
        try {
            await axios.patch(`/api/v1/admin/gift-requests/${id}/status`, {
                status,
            });
            queryClient.invalidateQueries({
                queryKey: ['admin-gift-requests'],
            });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            flash(`Request marked ${status.toLowerCase()}.`);
        } catch (err) {
            console.error('Failed to update gift status:', err);
            flash('Could not change the status.', true);
            throw err;
        }
    };

    const deleteGiftRequest = async (id) => {
        const ok = await confirm({
            title: 'Delete this request?',
            message:
                'The sender, the recipient and the picked items go with it.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            danger: true,
        });
        if (!ok) return;
        try {
            await axios.delete(`/api/v1/admin/gift-requests/${id}`);
            queryClient.invalidateQueries({
                queryKey: ['admin-gift-requests'],
            });
            queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
            flash('Request deleted.');
        } catch (err) {
            console.error('Failed to delete gift request:', err);
            flash('Could not delete the request.', true);
        }
    };

    const refreshRequests = () => {
        queryClient.invalidateQueries({ queryKey: ['admin-gift-requests'] });
    };

    const [visibleCount, setVisibleRows] = useState(6);

    const matching = useMemo(() => {
        if (filter === 'All') return giftRequests || [];
        return (giftRequests || []).filter((r) => r.status === filter);
    }, [giftRequests, filter]);

    const visibleRequests = useMemo(
        () => matching.slice(0, visibleCount),
        [matching, visibleCount]
    );

    const hasMore =
        visibleCount < matching.length ||
        (filter === 'All' &&
            giftRequestsPagination.currentPage <
                giftRequestsPagination.lastPage);

    const handleLoadMore = async () => {
        if (visibleCount < matching.length) {
            setVisibleRows((v) => v + 6);
        } else if (
            filter === 'All' &&
            giftRequestsPagination.currentPage < giftRequestsPagination.lastPage
        ) {
            setGiftPage((prev) => prev + 1);
            setVisibleRows((v) => v + 6);
        }
    };

    return (
        <div className="mx-auto mt-4 max-w-[1240px] px-4 pb-16 font-sans text-foreground sm:px-6">
            <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Clients
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Gift requests
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {giftRequestsPagination.total} requests in all
                    </p>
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

                {giftRequests.length > 0 && (
                    <div className="flex flex-wrap items-center gap-px border border-border bg-border">
                        {FILTERS.map((f) => {
                            const active = filter === f;
                            return (
                                <button
                                    key={f}
                                    type="button"
                                    onClick={() => {
                                        setFilter(f);
                                        setVisibleRows(6);
                                    }}
                                    className={`h-8 px-3 text-[11px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-card text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {f}
                                </button>
                            );
                        })}
                    </div>
                )}

                {giftRequestsLoading && giftRequests.length === 0 ? (
                    <div className="flex justify-center border border-border bg-card py-24">
                        <LumaSpin size="lg" />
                    </div>
                ) : giftRequests.length === 0 ? (
                    <div className="border border-border bg-card px-6 py-16 text-center">
                        <Gift
                            size={18}
                            strokeWidth={1.4}
                            className="mx-auto text-muted-foreground/60"
                        />
                        <p className="mt-3 text-[13px] text-foreground">
                            No gift requests yet
                        </p>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                            Requests made on the gift page land here for staff
                            to build.
                        </p>
                    </div>
                ) : visibleRequests.length === 0 ? (
                    <div className="border border-border bg-card px-6 py-16 text-center">
                        <p className="text-[13px] text-foreground">
                            Nothing {filter} here
                        </p>
                        <p className="mt-1 text-[12px] text-muted-foreground">
                            Try another status.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                            {visibleRequests.map((request) => (
                                <GiftRequestCard
                                    key={request.id}
                                    request={request}
                                    onUpdate={updateGiftRequestStatus}
                                    onDelete={deleteGiftRequest}
                                    onRefresh={refreshRequests}
                                    flash={flash}
                                />
                            ))}
                        </div>

                        {hasMore && (
                            <div className="flex justify-center pt-2">
                                <button
                                    type="button"
                                    onClick={handleLoadMore}
                                    className="inline-flex h-9 items-center gap-2 border border-border px-4 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                >
                                    Load more
                                    <ChevronDown size={12} strokeWidth={1.8} />
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default CustomizeGiftManager;
