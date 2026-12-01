import React, { useState, useEffect, useRef, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search as SearchIcon, SlidersHorizontal, ChevronDown, X } from 'lucide-react';

// framer-motion's prop types do not resolve under this TS config.
const MotionDiv = motion.div as any;

interface SortOption {
    value: string;
    label: string;
}

const sortOptions: SortOption[] = [
    { value: 'newest', label: 'Newest first' },
    { value: 'price_low', label: 'Price, low to high' },
    { value: 'price_high', label: 'Price, high to low' },
    { value: 'featured', label: 'Featured first' },
];

interface ControlsProps {
    sortOrder: string;
    setSortOrder: (order: string) => void;
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    selectedCollections: string[];
    collections: any[];
    handleCollectionToggle: (slug: string) => void;
    clearFilters: () => void;
    removeCollectionFilter: (slug: string) => void;
}

const triggerClass = 'flex w-full items-center justify-between gap-3 whitespace-nowrap px-4 py-2 text-[10.5px] uppercase tracking-[0.18em] transition-colors duration-300';

const panelClass = 'absolute left-0 right-0 z-[60] mt-2 border border-[#0d3542]/15 bg-[#faf8f3] p-4 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]';

export const ProductListControls: React.FC<ControlsProps> = memo(({
    sortOrder,
    setSortOrder,
    searchQuery,
    setSearchQuery,
    selectedCollections,
    collections,
    handleCollectionToggle,
    clearFilters,
    removeCollectionFilter,
}) => (
    <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-6">
            {/* Search reads as a line of type rather than a boxed input. */}
            <div className="relative flex-1">
                <SearchIcon
                    size={15}
                    className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[#35505a]/85"
                />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search the collection"
                    aria-label="Search the collection"
                    className="w-full border-b border-[#0d3542]/20 bg-transparent py-2 pl-6 text-[13.5px] text-[#0d3542] placeholder:text-[#35505a]/85 focus:border-[#0d3542] focus:outline-none"
                />
            </div>

            <div className="flex items-stretch gap-3">
                <CollectionDropdown
                    collections={collections}
                    selectedCollections={selectedCollections}
                    handleCollectionToggle={handleCollectionToggle}
                />
                <FilterSortDropdown sortOrder={sortOrder} setSortOrder={setSortOrder} />
            </div>
        </div>

        <AnimatePresence>
            {(selectedCollections.length > 0 || searchQuery) && (
                <MotionDiv
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-wrap items-center gap-2"
                >
                    {searchQuery ? (
                        <FilterTag onRemove={() => setSearchQuery('')}>
                            &ldquo;{searchQuery}&rdquo;
                        </FilterTag>
                    ) : null}

                    {selectedCollections.map((slug) => (
                        <FilterTag key={slug} onRemove={() => removeCollectionFilter(slug)}>
                            {collections.find((c) => c.slug === slug)?.name || slug}
                        </FilterTag>
                    ))}

                    <button
                        type="button"
                        onClick={clearFilters}
                        className="ml-1 text-[10.5px] uppercase tracking-[0.18em] text-[#8b6b4d] transition-colors duration-300 hover:text-[#0d3542]"
                    >
                        Clear all
                    </button>
                </MotionDiv>
            )}
        </AnimatePresence>
    </div>
));

const CollectionDropdown: React.FC<{ collections: any[]; selectedCollections: string[]; handleCollectionToggle: (slug: string) => void }> = memo(({ collections, selectedCollections, handleCollectionToggle }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div ref={dropdownRef} className="relative flex-1 md:flex-none md:min-w-[168px]">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-haspopup="true"
                className={`${triggerClass} border border-[#0d3542]/25 ${isOpen || selectedCollections.length > 0 ? 'text-[#0d3542]' : 'text-[#35505a]/85'} hover:border-[#0d3542]/50`}
            >
                <span className="flex items-center gap-2 truncate">
                    <SlidersHorizontal size={13} className={selectedCollections.length > 0 ? 'text-[#8b6b4d]' : ''} />
                    <span className="truncate">Collections</span>
                </span>
                <ChevronDown size={13} className={`shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen ? (
                    <MotionDiv
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18 }}
                        className={`${panelClass} md:left-0 md:w-[420px]`}
                    >
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {collections.map((c) => {
                                const active = selectedCollections.includes(c.slug);
                                return (
                                    <button
                                        key={c.id ?? c.slug}
                                        type="button"
                                        onClick={() => handleCollectionToggle(c.slug)}
                                        aria-pressed={active}
                                        className={`border px-3 py-2 text-left text-[11px] leading-[1.4] transition-colors duration-200 ${
                                            active
                                                ? 'border-[#0d3542] bg-[#0d3542] text-[#faf8f3]'
                                                : 'border-[#0d3542]/15 text-[#35505a]/85 hover:border-[#0d3542]/45 hover:text-[#0d3542]'
                                        }`}
                                    >
                                        {c.name}
                                    </button>
                                );
                            })}
                        </div>
                    </MotionDiv>
                ) : null}
            </AnimatePresence>
        </div>
    );
});

const FilterSortDropdown: React.FC<{ sortOrder: string; setSortOrder: (order: string) => void }> = memo(({ sortOrder, setSortOrder }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const current = sortOptions.find((option) => option.value === sortOrder)?.label ?? 'Sort';

    return (
        <div ref={dropdownRef} className="relative flex-1 md:flex-none md:min-w-[190px]">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-haspopup="true"
                className={`${triggerClass} border border-[#0d3542]/25 ${isOpen ? 'text-[#0d3542]' : 'text-[#35505a]/85'} hover:border-[#0d3542]/50`}
            >
                <span className="truncate">{current}</span>
                <ChevronDown size={13} className={`shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen ? (
                    <MotionDiv
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18 }}
                        className={`${panelClass} md:left-auto md:right-0 md:w-[240px]`}
                    >
                        <div className="divide-y divide-[#0d3542]/10">
                            {sortOptions.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        setSortOrder(option.value);
                                        setIsOpen(false);
                                    }}
                                    aria-pressed={sortOrder === option.value}
                                    className={`block w-full py-2.5 text-left text-[12.5px] leading-[1.4] transition-colors duration-200 ${
                                        sortOrder === option.value
                                            ? 'text-[#0d3542]'
                                            : 'text-[#35505a]/85 hover:text-[#0d3542]'
                                    }`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </MotionDiv>
                ) : null}
            </AnimatePresence>
        </div>
    );
});

interface FilterTagProps {
    children: React.ReactNode;
    onRemove: () => void;
}

const FilterTag: React.FC<FilterTagProps> = memo(({ children, onRemove }) => (
    <span className="inline-flex items-center gap-2 border border-[#0d3542]/20 py-1.5 pl-3 pr-1.5 text-[11px] text-[#0d3542]">
        <span className="truncate">{children}</span>
        <button
            type="button"
            onClick={onRemove}
            aria-label="Remove filter"
            className="p-0.5 text-[#35505a]/85 transition-colors hover:text-[#0d3542]"
        >
            <X size={12} />
        </button>
    </span>
));