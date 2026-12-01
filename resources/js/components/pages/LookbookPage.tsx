import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useLookbook } from '../../hooks/useProducts';
import { LOOKBOOK_CATEGORIES } from '../../data/lookbook.js';
import OptimizedImage from '../common/OptimizedImage.jsx';
import SEO from '../common/SEO';

// framer-motion's prop types do not resolve under this TS config.
const MotionDiv = motion.div as any;

const ITEMS_PER_PAGE = 12;

const GRID_CONFIG: Record<string, string> = {
    large: 'grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-14 md:gap-x-12',
    medium: 'grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12 md:gap-x-8',
    small: 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10 md:gap-x-6',
};

const SORT_OPTIONS = [
    { id: 'newest', name: 'Newest first' },
    { id: 'oldest', name: 'Oldest first' },
    { id: 'a-z', name: 'A to Z' },
    { id: 'z-a', name: 'Z to A' },
];

/** Two, three or four to a row. Numerals rather than icons: the row count is
 *  the thing being chosen, so say it. */
const DENSITIES: { id: string; columns: string; label: string }[] = [
    { id: 'large', columns: '2', label: 'Two to a row' },
    { id: 'medium', columns: '3', label: 'Three to a row' },
    { id: 'small', columns: '4', label: 'Four to a row' },
];

const LookbookPage: React.FC = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const filter = searchParams.get('filter') || 'all';
    const sort = searchParams.get('sort') || 'newest';
    const grid = GRID_CONFIG[searchParams.get('grid') || 'small'] ? searchParams.get('grid') || 'small' : 'small';

    const [currentPage, setCurrentPage] = useState(1);
    const { data: items, isLoading, isError } = useLookbook();
    const listTop = useRef<HTMLDivElement>(null);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [filter, sort]);

    const updateParams = useCallback(
        (key: string, value: string) => {
            const next = new URLSearchParams(searchParams);
            next.set(key, value);
            setSearchParams(next);
        },
        [searchParams, setSearchParams]
    );

    const visible = useMemo(() => {
        let result = [...((items as any[]) || [])];

        if (filter !== 'all') {
            result = result.filter((item) => item.category_slug === filter || item.collection_slug === filter);
        }

        switch (sort) {
            case 'a-z':
                result.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                break;
            case 'z-a':
                result.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
                break;
            case 'oldest':
                result.reverse();
                break;
            default:
                break;
        }

        return result;
    }, [items, filter, sort]);

    const shown = useMemo(() => visible.slice(0, currentPage * ITEMS_PER_PAGE), [visible, currentPage]);
    const hasMore = shown.length < visible.length;

    return (
        <div className="min-h-[100dvh] bg-[#faf8f3] text-[#0d3542] selection:bg-[#0d3542] selection:text-[#faf8f3]">
            <SEO
                title="Lookbook | Attire Lounge"
                description="The current season, photographed. Every look in the Attire Lounge lookbook is a piece we keep."
            />

            <header className="mx-auto max-w-[1400px] px-6 pt-9 md:px-10 md:pt-[132px]">
                <h1 className="max-w-[20ch] font-serif text-[clamp(30px,4vw,52px)] leading-[1.1] tracking-[-0.01em] text-[#0d3542]">
                    The lookbook
                </h1>
                <p className="mt-4 max-w-[56ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                    Pieces from the current season, photographed for the archive. Open a look to see the piece, its
                    fabric and what it comes in.
                </p>
                <p className="mt-3 text-[12px] uppercase tracking-[0.16em] text-[#35505a]/85">
                    {isLoading ? 'Loading looks' : `${visible.length} ${visible.length === 1 ? 'look' : 'looks'}`}
                </p>
            </header>

            <main className="mx-auto max-w-[1400px] px-6 pb-24 md:px-10 md:pb-32">
                <div className="mt-8 flex flex-col gap-5 border-b border-[#0d3542]/12 pb-4 lg:flex-row lg:items-end lg:justify-between">
                    {/* Categories scroll sideways on a phone rather than wrapping
                        into three ragged rows. */}
                    <div className="-mx-6 flex gap-5 overflow-x-auto px-6 scrollbar-hide lg:mx-0 lg:px-0">
                        {LOOKBOOK_CATEGORIES.map((category) => {
                            const active = filter === category.id;
                            return (
                                <button
                                    key={category.id}
                                    type="button"
                                    onClick={() => updateParams('filter', category.id)}
                                    aria-pressed={active}
                                    className={`shrink-0 whitespace-nowrap border-b pb-1.5 text-[11px] uppercase tracking-[0.18em] transition-colors duration-300 ${
                                        active
                                            ? 'border-[#0d3542] text-[#0d3542]'
                                            : 'border-transparent text-[#35505a]/85 hover:text-[#0d3542]'
                                    }`}
                                >
                                    {category.name}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center justify-between gap-6 lg:justify-end">
                        <div className="flex items-center" role="group" aria-label="Looks per row">
                            {DENSITIES.map((density) => {
                                const active = grid === density.id;
                                return (
                                    <button
                                        key={density.id}
                                        type="button"
                                        onClick={() => updateParams('grid', density.id)}
                                        aria-pressed={active}
                                        aria-label={density.label}
                                        title={density.label}
                                        className={`-ml-px h-9 w-9 border text-[11px] first:ml-0 transition-colors duration-200 ${
                                            active
                                                ? 'border-[#0d3542] bg-[#0d3542] text-[#faf8f3]'
                                                : 'border-[#0d3542]/25 text-[#35505a]/85 hover:border-[#0d3542]/60 hover:text-[#0d3542]'
                                        }`}
                                    >
                                        {density.columns}
                                    </button>
                                );
                            })}
                        </div>

                        <SortDropdown current={sort} onChange={(value) => updateParams('sort', value)} />
                    </div>
                </div>

                <div ref={listTop} className="mt-10">
                    <AnimatePresence mode="wait">
                        {isLoading ? (
                            <MotionDiv key="skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <div className={GRID_CONFIG[grid]}>
                                    {Array.from({ length: grid === 'large' ? 4 : 8 }).map((_, i) => (
                                        <div key={i}>
                                            <div className="aspect-[3/4] animate-pulse bg-[#efece5]" />
                                            <div className="mt-3 h-2.5 w-1/3 animate-pulse bg-[#efece5]" />
                                            <div className="mt-2 h-3 w-2/3 animate-pulse bg-[#efece5]" />
                                        </div>
                                    ))}
                                </div>
                            </MotionDiv>
                        ) : isError ? (
                            <MotionDiv key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-t border-[#0d3542]/12 pt-8">
                                <p className="text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                                    The lookbook did not load. Refresh, or write to us and we will send the pictures.
                                </p>
                                <Link
                                    to="/contact"
                                    className="mt-4 inline-block border border-[#0d3542]/80 px-[20px] py-[10px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3]"
                                >
                                    Write to us
                                </Link>
                            </MotionDiv>
                        ) : visible.length === 0 ? (
                            <MotionDiv key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-t border-[#0d3542]/12 pt-8">
                                <p className="text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                                    Nothing shot for this yet.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => updateParams('filter', 'all')}
                                    className="mt-4 border border-[#0d3542]/80 px-[20px] py-[10px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px"
                                >
                                    Show everything
                                </button>
                            </MotionDiv>
                        ) : (
                            <MotionDiv
                                key={`${filter}-${sort}-${grid}`}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                                className={GRID_CONFIG[grid]}
                            >
                                {shown.map((look: any) => (
                                    <LookTile key={look.id} look={look} />
                                ))}
                            </MotionDiv>
                        )}
                    </AnimatePresence>
                </div>

                {hasMore ? (
                    <div className="mt-16 border-t border-[#0d3542]/12 pt-10">
                        <button
                            type="button"
                            onClick={() => {
                                setCurrentPage((page) => page + 1);
                                listTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                            className="border border-[#0d3542]/80 px-[24px] py-[12px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px"
                        >
                            Show more looks
                        </button>
                    </div>
                ) : null}
            </main>
        </div>
    );
};

/** Photograph, then the label underneath. Nothing is pinned onto the picture. */
const LookTile: React.FC<{ look: any }> = ({ look }) => {
    const src = look.src || (look.images && look.images[0]);
    const name = look.name || look.title || 'Untitled';

    return (
        <Link to={`/product/${look.slug || look.id}`} className="group block">
            <div className="relative aspect-[3/4] overflow-hidden bg-[#efece5]">
                {src ? (
                    <OptimizedImage
                        src={src}
                        alt={name}
                        containerClassName="h-full w-full"
                        className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.02]"
                        objectFit="cover"
                        loading="lazy"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <span className="text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85">Unphotographed</span>
                    </div>
                )}
            </div>

            <div className="mt-3 border-t border-[#0d3542]/12 pt-2.5">
                {look.collection ? (
                    <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#8b6b4d]">{look.collection}</p>
                ) : null}
                <h3 className="mt-1 font-serif text-[15px] leading-[1.3] text-[#0d3542]">{name}</h3>
            </div>
        </Link>
    );
};

const SortDropdown: React.FC<{ current: string; onChange: (value: string) => void }> = ({ current, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) setIsOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const active = SORT_OPTIONS.find((option) => option.id === current) || SORT_OPTIONS[0];

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-haspopup="true"
                className="flex items-center gap-2 whitespace-nowrap border-b border-transparent pb-1.5 text-[11px] uppercase tracking-[0.18em] text-[#35505a]/85 transition-colors duration-300 hover:text-[#0d3542]"
            >
                Sort: <span className="text-[#0d3542]">{active.name}</span>
                <ChevronDown size={12} className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen ? (
                    <MotionDiv
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18 }}
                        className="absolute right-0 z-30 mt-2 w-[220px] border border-[#0d3542]/15 bg-[#faf8f3] p-3 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]"
                    >
                        <div className="divide-y divide-[#0d3542]/10">
                            {SORT_OPTIONS.map((option) => (
                                <button
                                    key={option.id}
                                    type="button"
                                    onClick={() => {
                                        onChange(option.id);
                                        setIsOpen(false);
                                    }}
                                    aria-pressed={current === option.id}
                                    className={`block w-full py-2.5 text-left text-[12.5px] leading-[1.4] transition-colors duration-200 ${
                                        current === option.id ? 'text-[#0d3542]' : 'text-[#35505a]/85 hover:text-[#0d3542]'
                                    }`}
                                >
                                    {option.name}
                                </button>
                            ))}
                        </div>
                    </MotionDiv>
                ) : null}
            </AnimatePresence>
        </div>
    );
};

export default LookbookPage;