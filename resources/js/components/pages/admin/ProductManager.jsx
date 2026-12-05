import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
    ShoppingBag,
    Search,
    Edit2,
    Trash2,
    ExternalLink,
    Plus,
    FolderPlus,
    Star,
    Eye,
    EyeOff,
    ChevronLeft,
    ChevronRight,
    Upload,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import OptimizedImage from '../../common/OptimizedImage.jsx';
import HouseSelect from '../../common/HouseSelect';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useAdmin } from './AdminContext';
import { useConfirm } from '@/components/ui/confirm-dialog';

const MICRO =
    'text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground';
const ICON_BTN =
    'relative inline-flex h-7 w-7 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[""] hover:border-foreground/30 hover:text-foreground disabled:pointer-events-none disabled:opacity-40';
const GHOST =
    'inline-flex h-10 items-center gap-2 border border-border px-3.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground';

const authToken = () =>
    localStorage.getItem('admin_token') ||
    sessionStorage.getItem('admin_token');

/* ------------------------------------------------------------------ */
/*  Row                                                                */
/* ------------------------------------------------------------------ */
const ProductRow = memo(
    ({
        product,
        onEdit,
        onDelete,
        onToggleVisibility,
        onToggleLookbook,
        isToggling,
    }) => {
        const hidden = !product.is_visible;

        return (
            <div
                className={`flex items-center gap-4 border-b border-border px-4 py-2.5 transition-colors duration-150 last:border-0 hover:bg-secondary/50 ${
                    hidden ? 'opacity-55' : ''
                }`}
            >
                <div className="h-11 w-11 shrink-0 overflow-hidden border border-border bg-secondary">
                    {product.images && product.images.length > 0 ? (
                        <OptimizedImage
                            src={product.images[0]}
                            alt={product.name}
                            containerClassName="h-full w-full"
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                            <ShoppingBag size={15} strokeWidth={1.5} />
                        </div>
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] text-foreground">
                        {product.name}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10.5px] text-muted-foreground">
                        {product.slug}
                    </p>
                </div>

                <div className="hidden w-28 shrink-0 sm:block">
                    <span className="block truncate text-[11px] text-muted-foreground">
                        {product.collection || 'Uncollected'}
                    </span>
                </div>

                <div className="hidden w-20 shrink-0 text-right md:block">
                    <span className="text-[12.5px] tabular-nums text-foreground">
                        ${product.price}
                    </span>
                </div>

                <div className="hidden w-16 shrink-0 justify-center md:flex">
                    {product.is_featured ? (
                        <Star
                            size={12}
                            className="fill-[#c47f08] text-[#c47f08]"
                        />
                    ) : null}
                </div>

                <div className="flex w-24 shrink-0 items-center gap-1.5">
                    <span
                        className={`h-1.5 w-1.5 shrink-0 ${
                            product.is_visible
                                ? 'bg-primary'
                                : 'bg-muted-foreground'
                        }`}
                    />
                    <span
                        className={`text-[10.5px] uppercase tracking-[0.12em] ${MICRO}`}
                    >
                        {product.is_visible ? 'Live' : 'Hidden'}
                    </span>
                </div>

                <div className="hidden w-24 shrink-0 lg:block">
                    {product.show_in_lookbook ? (
                        <span className="text-[10.5px] uppercase tracking-[0.12em] text-foreground">
                            In lookbook
                        </span>
                    ) : null}
                </div>

                <div className="flex w-[132px] shrink-0 items-center justify-end gap-1">
                    <button
                        type="button"
                        onClick={() =>
                            onToggleLookbook(
                                product.id,
                                product.show_in_lookbook
                            )
                        }
                        disabled={isToggling}
                        title={
                            product.show_in_lookbook
                                ? 'Remove from lookbook'
                                : 'Add to lookbook'
                        }
                        className={`${ICON_BTN} ${
                            product.show_in_lookbook ? 'text-foreground' : ''
                        }`}
                    >
                        <Eye size={12} strokeWidth={1.6} />
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            onToggleVisibility(product.id, product.is_visible)
                        }
                        disabled={isToggling}
                        title={
                            product.is_visible
                                ? 'Hide from storefront'
                                : 'Show on storefront'
                        }
                        className={ICON_BTN}
                    >
                        {product.is_visible ? (
                            <EyeOff size={12} strokeWidth={1.6} />
                        ) : (
                            <Eye size={12} strokeWidth={1.6} />
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => onEdit(product.slug)}
                        title="Edit product"
                        className={ICON_BTN}
                    >
                        <Edit2 size={12} strokeWidth={1.6} />
                    </button>
                    {product.is_visible && (
                        <a
                            href={`/product/${product.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View on the storefront"
                            className={ICON_BTN}
                        >
                            <ExternalLink size={12} strokeWidth={1.6} />
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => onDelete(product)}
                        title="Delete product"
                        className={`${ICON_BTN} hover:border-destructive/40 hover:text-destructive`}
                    >
                        <Trash2 size={12} strokeWidth={1.6} />
                    </button>
                </div>
            </div>
        );
    }
);

/* ------------------------------------------------------------------ */
/*  Main                                                               */
/* ------------------------------------------------------------------ */
const ProductManager = () => {
    const { collections } = useAdmin();
    const { confirm } = useConfirm();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const [searchInput, setSearchInput] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCollection, setSelectedCollection] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [togglingId, setTogglingId] = useState(null);
    const [notice, setNotice] = useState(null);
    const ITEMS_PER_PAGE = 30;

    const flash = useCallback((message) => {
        setNotice(message);
        setTimeout(
            () =>
                setNotice((current) => (current === message ? null : current)),
            4000
        );
    }, []);

    const { data: allProducts = [], isLoading: loading } = useQuery({
        queryKey: ['admin-products'],
        queryFn: async () => {
            const { data } = await axios.get('/api/v1/products', {
                params: { per_page: 1000, include_hidden: true },
            });
            return data.data;
        },
        staleTime: 30 * 1000,
        refetchOnMount: true,
    });

    useEffect(() => {
        const timer = setTimeout(() => setSearchTerm(searchInput), 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCollection]);

    const filteredProducts = useMemo(() => {
        const term = searchTerm.toLowerCase();
        return allProducts.filter((product) => {
            const matchesSearch =
                !term ||
                product.name.toLowerCase().includes(term) ||
                product.slug.toLowerCase().includes(term);
            const matchesCollection =
                selectedCollection === 'all' ||
                product.collection_slug === selectedCollection;
            return matchesSearch && matchesCollection;
        });
    }, [allProducts, searchTerm, selectedCollection]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
    );
    const visibleProducts = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredProducts, currentPage]);

    const pageRange = useMemo(() => {
        const range = [];
        const maxVisible = 5;
        let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let end = Math.min(totalPages, start + maxVisible - 1);
        if (end - start + 1 < maxVisible)
            start = Math.max(1, end - maxVisible + 1);
        for (let i = start; i <= end; i++) range.push(i);
        return range;
    }, [currentPage, totalPages]);

    const stats = useMemo(() => {
        const live = allProducts.filter((p) => p.is_visible).length;
        return {
            total: allProducts.length,
            live,
            hidden: allProducts.length - live,
            lookbook: allProducts.filter((p) => p.show_in_lookbook).length,
        };
    }, [allProducts]);

    const handleEdit = useCallback(
        (slug) => {
            navigate(`/admin/products/${slug}/edit`);
        },
        [navigate]
    );

    const patchProduct = useCallback(
        async (productId, payload, field, failMessage) => {
            setTogglingId(productId);
            queryClient.setQueryData(['admin-products'], (oldData) => {
                if (!oldData) return oldData;
                return oldData.map((p) =>
                    p.id === productId ? { ...p, ...payload } : p
                );
            });
            try {
                const response = await axios.put(
                    `/api/v1/admin/products/${productId}`,
                    payload,
                    {
                        headers: { Authorization: `Bearer ${authToken()}` },
                    }
                );
                if (!response.data.success) throw new Error('Failed to update');
            } catch (error) {
                console.error(`Failed to toggle ${field}:`, error);
                queryClient.invalidateQueries(['admin-products']);
                flash(failMessage);
            } finally {
                setTogglingId(null);
            }
        },
        [queryClient, flash]
    );

    const toggleLookbook = useCallback(
        (productId, currentLookbook) =>
            patchProduct(
                productId,
                { show_in_lookbook: !currentLookbook },
                'lookbook',
                'Could not change the lookbook status.'
            ),
        [patchProduct]
    );

    const toggleVisibility = useCallback(
        (productId, currentVisibility) =>
            patchProduct(
                productId,
                { is_visible: !currentVisibility },
                'visibility',
                'Could not change the visibility.'
            ),
        [patchProduct]
    );

    const handleDelete = useCallback(
        async (product) => {
            const ok = await confirm({
                title: `Delete ${product.name}?`,
                message:
                    'The product and its images are removed for good. This cannot be undone.',
                confirmLabel: 'Delete',
                cancelLabel: 'Cancel',
                danger: true,
            });
            if (!ok) return;

            try {
                const response = await axios.delete(
                    `/api/v1/admin/products/${product.id}`,
                    {
                        headers: { Authorization: `Bearer ${authToken()}` },
                    }
                );
                if (response.data.success) {
                    queryClient.invalidateQueries(['admin-products']);
                    flash(`${product.name} deleted.`);
                } else {
                    throw new Error(response.data.message || 'Unknown error');
                }
            } catch (error) {
                console.error('Deletion failed!', error);
                flash(
                    'Could not delete it: ' +
                        (error.response?.data?.message || error.message)
                );
            }
        },
        [confirm, queryClient, flash]
    );

    const figures = [
        { label: 'Products', value: stats.total },
        { label: 'Live', value: stats.live },
        { label: 'Hidden', value: stats.hidden },
        { label: 'In lookbook', value: stats.lookbook },
    ];

    const collectionOptions = useMemo(
        () => [{ name: 'All collections', slug: 'all' }, ...collections],
        [collections]
    );

    return (
        <div className="mx-auto max-w-[1240px] px-4 py-6 font-sans text-foreground sm:px-6 sm:py-8">
            <header className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p
                        className={`${MICRO} text-[#7a5c40] dark:text-[#b18a62]`}
                    >
                        Catalogue
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Product library
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {filteredProducts.length} shown · {stats.live} live
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => navigate('/admin/collections')}
                        className={GHOST}
                    >
                        <FolderPlus size={13} strokeWidth={1.6} />
                        Collections
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/admin/products/bulk')}
                        className={GHOST}
                    >
                        <Upload size={13} strokeWidth={1.6} />
                        Bulk
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/admin/products/new')}
                        className="inline-flex h-10 items-center gap-2 bg-primary px-4 text-[11px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                    >
                        <Plus size={13} strokeWidth={1.8} />
                        New product
                    </button>
                </div>
            </header>

            <div className="mt-4 space-y-4">
                {notice && (
                    <p className="border-l-2 border-l-primary bg-secondary px-4 py-3 text-[12.5px] text-foreground">
                        {notice}
                    </p>
                )}

                <section className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
                    {figures.map((f) => (
                        <div key={f.label} className="bg-card px-4 py-3.5">
                            <p className={MICRO}>{f.label}</p>
                            <p className="mt-1.5 text-[18px] leading-none tabular-nums text-foreground">
                                {f.value}
                            </p>
                        </div>
                    ))}
                </section>

                <section className="flex flex-col gap-2 border border-border bg-card p-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search
                            size={13}
                            strokeWidth={1.6}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                        />
                        <input
                            type="text"
                            placeholder="Name or slug"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            className="h-[46px] w-full border border-border bg-secondary pl-9 pr-3 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40"
                        />
                    </div>

                    <div className="sm:w-64">
                        <HouseSelect
                            id="product-collection"
                            ariaLabel="Filter by collection"
                            variant="control"
                            value={selectedCollection}
                            onChange={setSelectedCollection}
                            options={collectionOptions}
                            placeholder="All collections"
                        />
                    </div>
                </section>

                {loading && allProducts.length === 0 ? (
                    <div className="flex justify-center border border-border bg-card py-24">
                        <LumaSpin size="lg" />
                    </div>
                ) : (
                    <>
                        <div className="hidden items-center gap-4 border-b border-border px-4 py-2 md:flex">
                            <div className="w-11" />
                            <div className={`${MICRO} flex-1`}>Product</div>
                            <div className={`${MICRO} hidden w-28 sm:block`}>
                                Collection
                            </div>
                            <div className={`${MICRO} w-20 text-right`}>
                                Price
                            </div>
                            <div className="w-16" />
                            <div className={`${MICRO} w-24`}>Status</div>
                            <div className={`${MICRO} hidden w-24 lg:block`}>
                                Lookbook
                            </div>
                            <div className={`${MICRO} w-[132px] text-right`}>
                                Actions
                            </div>
                        </div>

                        <div className="border border-border bg-card md:border-t-0">
                            {visibleProducts.length > 0 ? (
                                visibleProducts.map((product) => (
                                    <ProductRow
                                        key={product.id}
                                        product={product}
                                        onEdit={handleEdit}
                                        onDelete={handleDelete}
                                        onToggleVisibility={toggleVisibility}
                                        onToggleLookbook={toggleLookbook}
                                        isToggling={togglingId === product.id}
                                    />
                                ))
                            ) : (
                                <div className="px-6 py-16 text-center">
                                    <p className="text-[13px] text-foreground">
                                        {searchTerm ||
                                        selectedCollection !== 'all'
                                            ? 'Nothing matches those filters'
                                            : 'No products yet'}
                                    </p>
                                    <p className="mt-1 text-[12px] text-muted-foreground">
                                        {searchTerm ||
                                        selectedCollection !== 'all'
                                            ? 'Clear the search or pick another collection.'
                                            : 'A product carries its images, price and stock.'}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between gap-3">
                            <p className="text-[11px] tabular-nums text-muted-foreground">
                                {filteredProducts.length
                                    ? `${(currentPage - 1) * ITEMS_PER_PAGE + 1}–${Math.min(
                                          currentPage * ITEMS_PER_PAGE,
                                          filteredProducts.length
                                      )} of ${filteredProducts.length}`
                                    : 'Nothing to show'}
                            </p>

                            {totalPages > 1 && (
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        title="Previous page"
                                        onClick={() =>
                                            setCurrentPage((p) =>
                                                Math.max(1, p - 1)
                                            )
                                        }
                                        disabled={currentPage === 1}
                                        className={`${ICON_BTN} h-8 w-8`}
                                    >
                                        <ChevronLeft
                                            size={13}
                                            strokeWidth={1.6}
                                        />
                                    </button>

                                    {pageRange[0] > 1 && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setCurrentPage(1)
                                                }
                                                className="h-8 min-w-8 border border-border px-2 text-[11px] tabular-nums text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                            >
                                                1
                                            </button>
                                            {pageRange[0] > 2 && (
                                                <span className="px-0.5 text-[10px] text-muted-foreground">
                                                    …
                                                </span>
                                            )}
                                        </>
                                    )}

                                    {pageRange.map((p) => (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => setCurrentPage(p)}
                                            className={`h-8 min-w-8 border px-2 text-[11px] tabular-nums transition-colors duration-150 ${
                                                p === currentPage
                                                    ? 'border-foreground/30 bg-secondary text-foreground'
                                                    : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground'
                                            }`}
                                        >
                                            {p}
                                        </button>
                                    ))}

                                    {pageRange[pageRange.length - 1] <
                                        totalPages && (
                                        <>
                                            {pageRange[pageRange.length - 1] <
                                                totalPages - 1 && (
                                                <span className="px-0.5 text-[10px] text-muted-foreground">
                                                    …
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setCurrentPage(totalPages)
                                                }
                                                className="h-8 min-w-8 border border-border px-2 text-[11px] tabular-nums text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                            >
                                                {totalPages}
                                            </button>
                                        </>
                                    )}

                                    <button
                                        type="button"
                                        title="Next page"
                                        onClick={() =>
                                            setCurrentPage((p) =>
                                                Math.min(totalPages, p + 1)
                                            )
                                        }
                                        disabled={currentPage === totalPages}
                                        className={`${ICON_BTN} h-8 w-8`}
                                    >
                                        <ChevronRight
                                            size={13}
                                            strokeWidth={1.6}
                                        />
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default ProductManager;
