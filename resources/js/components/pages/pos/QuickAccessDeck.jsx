import React, { useState } from 'react';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import { usePOS } from './POSContext';
import { ArrowLeft, Package } from 'lucide-react';
import { useAdmin } from '../admin/AdminContext';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';

const QuickAccessDeck = ({ onClose }) => {
    const { activeOutlet } = useAdmin();
    const [activeTab, setActiveTab] = useState(
        activeOutlet === 'attire_lounge' ? 'services' : 'drinks'
    );
    const [selectedCategory, setSelectedCategory] = useState(null);
    const { addItem } = usePOS();

    // Map user-friendly names to DB categories (garments excluded — use full catalog)
    const accessoryGroups = [
        { id: 'necktie', label: 'Neck Tie', cats: ['NECK TIE'] },
        { id: 'bowtie', label: 'Bow Tie', cats: ['BOW TIE'] },
        { id: 'ascot', label: 'Ascot', cats: ['CRAVAT'] },
        { id: 'scarf', label: 'Scarf', cats: ['SCARF'] },
        { id: 'pocket', label: 'Pocket Square', cats: ['POCKET SQUARE'] },
        {
            id: 'lapelpin',
            label: 'Lapel & Collar Pin',
            cats: ['LAPEL PIN', 'COLLAR PIN'],
        },
        { id: 'cufflinks', label: 'Cufflinks', cats: ['CUFFLINKS'] },
        { id: 'tieclip', label: 'Tie Clip', cats: ['TIE CLIP'] },
        { id: 'button', label: 'Button', cats: ['BUTTON'] },
        {
            id: 'waist',
            label: 'Waist & Support',
            cats: ['CUMMERBUND', 'SUSPENDERS', 'BELT'],
        },
        {
            id: 'timepieces',
            label: 'Timepieces & Jewelry',
            cats: ['POCKET WATCH', 'JEWELRY'],
        },
        { id: 'bags', label: 'Bags & Boxes', cats: ['BAG', 'BOX'] },
    ];

    // Query for Services
    const { data: services = [], isLoading: loadingServices } = useQuery({
        queryKey: ['quick-access-services', activeOutlet],
        queryFn: async () => {
            const { data } = await axios.get(
                '/api/v1/admin/pos/products/services',
                {
                    headers: { 'X-Active-Outlet': activeOutlet },
                }
            );
            return data || [];
        },
        staleTime: 5 * 60 * 1000,
    });

    // Query for Categories
    const { data: drinkCategories = [], isLoading: loadingCategories } =
        useQuery({
            queryKey: ['quick-access-categories', activeOutlet],
            queryFn: async () => {
                const { data } = await axios.get(
                    '/api/v1/admin/pos/products/categories',
                    {
                        headers: { 'X-Active-Outlet': activeOutlet },
                    }
                );
                const rows = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.data)
                      ? data.data
                      : [];
                return rows.filter(Boolean).map((cat) => ({
                    id: cat.toLowerCase().replace(/\s+/g, '-'),
                    label: cat,
                    cats: [cat],
                }));
            },
            staleTime: 5 * 60 * 1000,
        });

    // Query for Products in Selected Category
    const { data: categoryProducts = [], isLoading: loadingProducts } =
        useQuery({
            queryKey: [
                'quick-access-products',
                selectedCategory?.id,
                activeOutlet,
            ],
            queryFn: async () => {
                if (!selectedCategory) return [];
                const { data } = await axios.get('/api/v1/admin/pos/products', {
                    params: {
                        category: selectedCategory.cats.join(','),
                        per_page: 200,
                    },
                    headers: { 'X-Active-Outlet': activeOutlet },
                });
                return data.data || [];
            },
            enabled: !!selectedCategory,
            staleTime: 2 * 60 * 1000,
        });

    const handleCategoryClick = (group) => {
        setSelectedCategory(group);
    };

    const loading = loadingServices || loadingCategories;

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <p className={MICRO}>Loading quick access</p>
            </div>
        );
    }

    const tabs = [
        {
            id: 'drinks',
            label: 'Drinks',
            show:
                ['caffeine', 'kravat'].includes(activeOutlet) &&
                drinkCategories.length > 0,
        },
        { id: 'services', label: 'Services', show: services.length > 0 },
        {
            id: 'accessories',
            label: 'Accessories',
            show: activeOutlet === 'attire_lounge',
        },
    ].filter((t) => t.show);

    const title = selectedCategory
        ? selectedCategory.label
        : activeTab === 'drinks'
          ? 'Drinks & brews'
          : activeTab === 'services'
            ? 'Services'
            : 'Accessories';

    return (
        <div className="animate-rise-in flex h-full select-none flex-col overflow-hidden font-sans">
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-4 py-2.5">
                <div className="min-w-0">
                    <p className="truncate text-[13px] text-foreground">
                        {title}
                    </p>
                    <p className={`mt-0.5 truncate ${MICRO}`}>
                        {selectedCategory
                            ? `${categoryProducts.length} item${categoryProducts.length === 1 ? '' : 's'}`
                            : 'Tap a group to open it'}
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    {selectedCategory ? (
                        <button
                            onClick={() => setSelectedCategory(null)}
                            className="inline-flex h-8 items-center gap-1.5 border border-border px-2.5 text-[10px] uppercase tracking-[0.14em] text-foreground transition-colors duration-150 hover:bg-secondary"
                        >
                            <ArrowLeft size={12} strokeWidth={1.8} />
                            Back
                        </button>
                    ) : (
                        tabs.length > 0 && (
                            <div className="flex border border-border">
                                {tabs.map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => setActiveTab(t.id)}
                                        className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] transition-colors duration-150 ${
                                            activeTab === t.id
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                        )
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        title="Close quick access (Esc)"
                        className="h-9 shrink-0 border border-border px-3 text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                    >
                        Close
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="attire-scrollbar flex-1 overflow-y-auto p-3">
                {selectedCategory ? (
                    loadingProducts ? (
                        <p className={`py-10 text-center ${MICRO}`}>Loading</p>
                    ) : categoryProducts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Package
                                size={24}
                                strokeWidth={1.4}
                                className="text-muted-foreground/40"
                            />
                            <p className="mt-3 text-[13px] text-foreground">
                                Nothing in here
                            </p>
                            <p className="mt-1 text-[11.5px] text-muted-foreground">
                                This group has no stock on the till.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-px border border-border bg-border">
                            {categoryProducts.map((p) => (
                                <button
                                    key={p.id}
                                    onClick={() => addItem(p)}
                                    className="flex flex-col items-start gap-1 bg-card p-3 text-left transition-colors duration-150 hover:bg-secondary"
                                >
                                    <span className="font-mono text-[9.5px] uppercase tracking-wide text-muted-foreground/70">
                                        {p.sku}
                                    </span>
                                    <span className="line-clamp-2 w-full text-[12px] leading-snug text-foreground">
                                        {p.display_name || p.name}
                                    </span>
                                    <span className="mt-auto font-mono text-[12.5px] tabular-nums text-foreground">
                                        ${parseFloat(p.price).toLocaleString()}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )
                ) : activeTab === 'services' ? (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-px border border-border bg-border">
                        {services.map((service) => (
                            <button
                                key={service.id}
                                onClick={() => {
                                    addItem({ ...service, is_service: true });
                                }}
                                className="flex min-h-[80px] flex-col items-start gap-1 bg-card p-3 text-left transition-colors duration-150 hover:bg-secondary"
                            >
                                <span className="line-clamp-2 w-full text-[12px] leading-snug text-foreground">
                                    {service.name}
                                </span>
                                <span className="mt-auto font-mono text-[12.5px] tabular-nums text-foreground">
                                    $
                                    {parseFloat(service.price).toLocaleString()}
                                </span>
                            </button>
                        ))}
                    </div>
                ) : activeTab === 'drinks' ? (
                    drinkCategories.length === 0 ? (
                        <p className={`py-10 text-center ${MICRO}`}>
                            No drink categories
                        </p>
                    ) : (
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-px border border-border bg-border">
                            {drinkCategories.map((group) => (
                                <button
                                    key={group.id}
                                    onClick={() => handleCategoryClick(group)}
                                    className="flex flex-col items-start gap-1 bg-card p-3 text-left transition-colors duration-150 hover:bg-secondary"
                                >
                                    <span className="text-[12px] uppercase tracking-[0.08em] text-foreground">
                                        {group.label}
                                    </span>
                                    <span className={MICRO}>Open</span>
                                </button>
                            ))}
                        </div>
                    )
                ) : (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-px border border-border bg-border">
                        {accessoryGroups.map((group) => (
                            <button
                                key={group.id}
                                onClick={() => handleCategoryClick(group)}
                                className="flex flex-col items-start gap-1 bg-card p-3 text-left transition-colors duration-150 hover:bg-secondary"
                            >
                                <span className="text-[12px] uppercase tracking-[0.08em] text-foreground">
                                    {group.label}
                                </span>
                                <span className={MICRO}>
                                    {group.cats.length} categor
                                    {group.cats.length === 1 ? 'y' : 'ies'}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default QuickAccessDeck;
