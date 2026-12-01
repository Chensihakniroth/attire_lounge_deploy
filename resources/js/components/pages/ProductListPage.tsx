import React, { useState, useMemo, useCallback, useTransition } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
// @ts-ignore
import GrainOverlay from '../common/GrainOverlay.jsx';
import SEO from '../common/SEO';
import ItemCard from './collections/ItemCard';
import { useInfiniteProducts, useCollections } from '../../hooks/useProducts';
import { Product } from '../../types';
// @ts-ignore
import useDebounce from '../../hooks/useDebounce';
import { ProductListControls } from './collections/ProductListControls';

// framer-motion's `m` factory loses its prop types under this TS config, so
// the wrapper is cast once here instead of adding a ts-ignore per element.
const MDiv = m.div as any;

const useQuery = () => {
    return new URLSearchParams(useLocation().search);
};

/** Eight placeholder tiles in the same rhythm as the real grid, so the page
 *  does not jump when the first page of products lands. */
const SkeletonGrid = () => (
    <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>
                <div className="aspect-[3/4] animate-pulse bg-[#efece5]" />
                <div className="mt-3 h-4 w-3/5 animate-pulse bg-[#efece5]" />
            </div>
        ))}
    </div>
);

const ProductListPage: React.FC = () => {
    const query = useQuery();
    const collectionQuery = query.get('collection');
    const { data: collectionsData } = useCollections();

    const collections = useMemo(() => collectionsData || [], [collectionsData]);

    const [isPending, startTransition] = useTransition();
    const [sortOrder, setSortOrder] = useState<string>('newest');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const debouncedSearch = useDebounce(searchQuery, 300);

    const [selectedCollections, setSelectedCollections] = useState<string[]>(() => {
        return collectionQuery ? [collectionQuery] : [];
    });

    const {
        data,
        isLoading,
        isFetchingNextPage,
        hasNextPage,
        fetchNextPage,
    } = useInfiniteProducts({
        category: selectedCollections.join(','),
        sort: sortOrder,
        search: debouncedSearch,
        per_page: 12,
    });

    const allLoadedProducts = useMemo<Product[]>(
        () => data?.pages.flatMap((page: any) => page.data ?? page ?? []) ?? [],
        [data]
    );

    const totalCount: number | null = useMemo(() => {
        const total = (data?.pages?.[0] as any)?.meta?.total;
        return typeof total === 'number' ? total : null;
    }, [data]);

    const currentCollection = useMemo(
        () => collections.find((c) => c.slug === selectedCollections[0]),
        [collections, selectedCollections]
    );

    const pageTitle = useMemo(() => {
        if (selectedCollections.length === 1 && currentCollection) {
            return currentCollection.name || currentCollection.title;
        }
        if (selectedCollections.length > 1) return 'Several collections';
        return 'All pieces';
    }, [selectedCollections, currentCollection]);

    const handleCollectionToggle = useCallback((slug: string) => {
        startTransition(() => {
            setSelectedCollections((prev) =>
                prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
            );
        });
    }, []);

    const clearFilters = useCallback(() => {
        startTransition(() => {
            setSelectedCollections([]);
            setSearchQuery('');
        });
    }, []);

    const removeCollectionFilter = useCallback((slug: string) => {
        startTransition(() => {
            setSelectedCollections((prev) => prev.filter((s) => s !== slug));
        });
    }, []);

    const handleLoadMore = useCallback(() => {
        if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    const handleSortChange = useCallback((order: string) => {
        startTransition(() => {
            setSortOrder(order);
        });
    }, []);

    const handleSearchChange = useCallback((value: string) => {
        setSearchQuery(value);
    }, []);

    return (
        <MDiv
            className="min-h-[100dvh] bg-[#faf8f3]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
        >
            <SEO
                title={
                    (selectedCollections.length === 1 && currentCollection?.meta_title)
                    || `${pageTitle} | Attire Lounge`
                }
                description={
                    (selectedCollections.length === 1 && currentCollection?.meta_description)
                    || `Ready-to-wear from ${pageTitle.toLowerCase()}, photographed the way it is worn.`
                }
            />
            <GrainOverlay />

            <header className="mx-auto max-w-[1400px] px-6 pt-9 md:px-10 md:pt-[132px]">
                <Link
                    to="/collections"
                    className="text-[11px] uppercase tracking-[0.2em] text-[#8b6b4d] transition-colors hover:text-[#0d3542]"
                >
                    All collections
                </Link>
                <h1 className="mt-4 max-w-[24ch] font-serif text-[clamp(28px,3.6vw,46px)] leading-[1.1] tracking-[-0.01em] text-[#0d3542]">
                    {pageTitle}
                </h1>
                <p className="mt-3 text-[12px] uppercase tracking-[0.16em] text-[#35505a]/85">
                    {totalCount !== null ? `${totalCount} pieces` : 'Loading pieces'}
                    {currentCollection?.year ? `, ${currentCollection.year}` : ''}
                </p>
            </header>

            <main className="mx-auto max-w-[1400px] px-6 pb-24 md:px-10 md:pb-32">
                <div className="mt-8 border-b border-[#0d3542]/12 pb-4">
                    <ProductListControls
                        sortOrder={sortOrder}
                        setSortOrder={handleSortChange}
                        searchQuery={searchQuery}
                        setSearchQuery={handleSearchChange}
                        selectedCollections={selectedCollections}
                        collections={collections}
                        handleCollectionToggle={handleCollectionToggle}
                        clearFilters={clearFilters}
                        removeCollectionFilter={removeCollectionFilter}
                    />
                </div>

                <div className={`mt-10 transition-opacity duration-300 ${isPending ? 'opacity-60' : 'opacity-100'}`}>
                    <AnimatePresence mode="wait">
                        {isLoading && allLoadedProducts.length === 0 ? (
                            <MDiv
                                key="loading-initial"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                            >
                                <SkeletonGrid />
                            </MDiv>
                        ) : allLoadedProducts.length > 0 ? (
                            <MDiv
                                key="product-results"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-4"
                            >
                                {allLoadedProducts.map((item, idx) => (
                                    <div
                                        key={item.id ?? `product-${idx}`}
                                        style={{
                                            contentVisibility: 'auto',
                                            containIntrinsicSize: 'auto 480px',
                                        }}
                                    >
                                        <ItemCard product={item} />
                                    </div>
                                ))}
                            </MDiv>
                        ) : (
                            <MDiv
                                key="empty"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="border-t border-[#0d3542]/12 pt-8"
                            >
                                <p className="text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                                    Nothing matches that yet.
                                </p>
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="mt-4 border border-[#0d3542]/80 px-[20px] py-[10px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px"
                                >
                                    Clear filters
                                </button>
                            </MDiv>
                        )}
                    </AnimatePresence>
                </div>

                {hasNextPage ? (
                    <div className="mt-16 border-t border-[#0d3542]/12 pt-10">
                        <button
                            type="button"
                            onClick={handleLoadMore}
                            disabled={isFetchingNextPage}
                            className="border border-[#0d3542]/80 px-[24px] py-[12px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px disabled:opacity-40"
                        >
                            {isFetchingNextPage ? 'Loading' : 'Load more'}
                        </button>
                    </div>
                ) : null}
            </main>
        </MDiv>
    );
};

export default ProductListPage;