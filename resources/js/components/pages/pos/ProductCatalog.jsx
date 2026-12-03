import React, {
    useState,
    useEffect,
    useMemo,
    useCallback,
    useRef,
} from 'react';
import { Check, ChevronDown, Hash, Layers, Activity, Tag } from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import axios from 'axios';
import { usePOS } from './POSContext';
import HouseSelect from '../../common/HouseSelect';
import Notice from '../../common/Notice';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const FIELD =
    'h-[46px] w-full border border-border bg-card px-3 text-[11.5px] uppercase tracking-[0.1em] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/50 focus:border-foreground/30';

// --- Sub-Components ---

const ProductLogRow = React.memo(
    React.forwardRef(({ product, isSelected, onToggleSelect }, ref) => {
        const low = product.stock_qty <= 5;

        return (
            <div ref={ref} className="relative">
                {isSelected && (
                    <span
                        aria-hidden
                        className="absolute inset-y-0 left-0 w-0.5 bg-primary"
                    />
                )}
                <div
                    onClick={() => onToggleSelect(product)}
                    className={`flex min-h-[52px] cursor-pointer items-center border-b border-border transition-colors duration-150 last:border-0 ${
                        isSelected ? 'bg-secondary' : 'hover:bg-secondary/60'
                    }`}
                >
                    {/* Custom Checkbox */}
                    <div className="flex w-16 shrink-0 items-center justify-center border-r border-border">
                        <span
                            className={`grid h-4 w-4 place-items-center border transition-colors duration-150 ${
                                isSelected
                                    ? 'border-primary bg-primary'
                                    : 'border-border'
                            }`}
                        >
                            {isSelected && (
                                <Check
                                    size={10}
                                    strokeWidth={3}
                                    className="text-primary-foreground"
                                />
                            )}
                        </span>
                    </div>

                    <div className="flex w-32 shrink-0 items-center gap-2 border-r border-border px-4">
                        <span
                            aria-hidden
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                product.stock_qty > 0
                                    ? 'bg-foreground/40'
                                    : 'bg-destructive'
                            }`}
                        />
                        <span
                            className={`text-[10px] uppercase tracking-[0.1em] ${
                                product.stock_qty > 0
                                    ? 'text-muted-foreground'
                                    : 'text-destructive'
                            }`}
                        >
                            {product.stock_qty > 0 ? 'In stock' : 'Out'}
                        </span>
                    </div>

                    <div className="w-40 shrink-0 truncate border-r border-border px-4 font-mono text-[11.5px] uppercase tracking-wide text-muted-foreground">
                        {product.sku}
                    </div>

                    <div className="flex h-full min-w-0 flex-1 items-center overflow-hidden border-r border-border px-4">
                        <p className="truncate text-[13.5px] text-foreground">
                            {product.display_name || product.name}
                        </p>
                    </div>

                    <div className="flex w-24 shrink-0 items-center justify-center border-r border-border px-3">
                        <span
                            className={`font-mono text-[12px] tabular-nums ${
                                low
                                    ? 'text-destructive'
                                    : 'text-muted-foreground'
                            }`}
                        >
                            {product.stock_qty}
                        </span>
                    </div>

                    <div className="flex w-32 shrink-0 items-center justify-end px-4 font-mono text-[14px] tabular-nums text-foreground">
                        ${parseFloat(product.price).toLocaleString()}
                    </div>
                </div>
            </div>
        );
    })
);

const FilterPanel = ({
    filters,
    categories,
    onChange,
    totalResults,
    searchQuery,
    onSearchQueryChange,
}) => {
    const stockOptions = [
        { value: 'all', label: 'All' },
        { value: 'in-stock', label: 'In stock' },
        { value: 'out-of-stock', label: 'Out' },
    ];

    const clearAll = () => {
        onChange({
            categories: [],
            stockStatus: 'all',
            name: '',
            attribute: '',
            code: '',
        });
    };

    const hasActiveFilters =
        filters.categories.length > 0 ||
        filters.stockStatus !== 'all' ||
        filters.name ||
        filters.attribute ||
        filters.code;

    return (
        <div className="noscrollbar flex h-full flex-col gap-6 overflow-y-auto bg-background p-5">
            <div className="flex items-baseline justify-between border-b border-border pb-3">
                <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {totalResults} match{totalResults === 1 ? '' : 'es'}
                </p>
                {hasActiveFilters && (
                    <button
                        onClick={clearAll}
                        className="text-[10.5px] uppercase tracking-[0.14em] text-primary transition-colors duration-150 hover:text-foreground"
                    >
                        Reset
                    </button>
                )}
            </div>

            {/* Availability */}
            <div>
                <p className={`mb-2 ${MICRO}`}>Availability</p>
                <div className="grid grid-cols-3 gap-px border border-border bg-border">
                    {stockOptions.map((opt) => {
                        const selected = filters.stockStatus === opt.value;
                        return (
                            <button
                                key={opt.value}
                                onClick={() =>
                                    onChange({
                                        ...filters,
                                        stockStatus: opt.value,
                                    })
                                }
                                className={`py-2 text-[10.5px] uppercase tracking-[0.1em] transition-colors duration-150 ${
                                    selected
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-card text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Product Group */}
            <div>
                <p className={`mb-2 ${MICRO}`}>Product group</p>
                <HouseSelect
                    id="catalogue-group"
                    ariaLabel="Product group"
                    variant="control"
                    value={filters.categories[0] || ''}
                    onChange={(val) =>
                        onChange({ ...filters, categories: val ? [val] : [] })
                    }
                    options={[
                        { label: 'All groups', value: '' },
                        ...categories.map((cat) => ({
                            label: cat,
                            value: cat,
                        })),
                    ]}
                    placeholder="All groups"
                />
            </div>

            {/* Specialised Search */}
            <div className="flex flex-col gap-4">
                <div>
                    <p className={`mb-2 ${MICRO}`}>Name</p>
                    <input
                        type="text"
                        placeholder="Product name"
                        value={filters.name || ''}
                        onChange={(e) =>
                            onChange({ ...filters, name: e.target.value })
                        }
                        className={FIELD}
                    />
                </div>
                <div>
                    <p className={`mb-2 ${MICRO}`}>Attribute</p>
                    <input
                        type="text"
                        placeholder="Size, fabric, colour"
                        value={filters.attribute || ''}
                        onChange={(e) =>
                            onChange({ ...filters, attribute: e.target.value })
                        }
                        className={FIELD}
                    />
                </div>
                <div>
                    <p className={`mb-2 ${MICRO}`}>Code</p>
                    <input
                        type="text"
                        placeholder="SKU or barcode"
                        value={filters.code || ''}
                        onChange={(e) =>
                            onChange({ ...filters, code: e.target.value })
                        }
                        className={FIELD}
                    />
                </div>
            </div>
        </div>
    );
};

// --- Product Catalog ---

const ProductCatalog = ({ onSearchClick }) => {
    const { addItem, addItems } = usePOS();

    const initialFilters = {
        categories: [],
        stockStatus: 'all',
        name: '',
        attribute: '',
        code: '',
    };

    const getInitialCache = () => {
        if (window.__posProductCache) {
            const cacheKey = JSON.stringify(initialFilters);
            if (window.__posProductCache[cacheKey]) {
                return window.__posProductCache[cacheKey];
            }
        }
        return null;
    };

    const initialCache = getInitialCache();

    const [products, setProducts] = useState(initialCache || []);
    const [categories, setCategories] = useState(
        window.__posCategoryCache || []
    );
    const [loading, setLoading] = useState(!initialCache);
    const [loadError, setLoadError] = useState(null);
    const [filters, setFilters] = useState(initialFilters);
    const [selectedProducts, setSelectedProducts] = useState(new Map());
    const [isAnimating, setIsAnimating] = useState(true);

    useEffect(() => {
        // Defer rendering the full list until the modal animation completes (220ms matches modal transition)
        const timer = setTimeout(() => setIsAnimating(false), 220);
        return () => clearTimeout(timer);
    }, []);

    // Fetch categories
    useEffect(() => {
        const fetchCategories = async () => {
            if (
                Array.isArray(window.__posCategoryCache) &&
                window.__posCategoryCache.length > 0
            ) {
                setCategories(window.__posCategoryCache);
            }
            try {
                const response = await axios.get(
                    '/api/v1/admin/pos/products/categories'
                );
                // Rendered with .map(), so anything but an array (an object, an
                // error body) used to take the whole catalogue down.
                const list = Array.isArray(response.data)
                    ? response.data
                    : Array.isArray(response.data?.data)
                      ? response.data.data
                      : [];
                window.__posCategoryCache = list;
                setCategories(list);
            } catch (err) {
                console.error('Failed to fetch categories');
                setLoadError(
                    (current) =>
                        current ||
                        'The category filters did not load. The list below is still complete.'
                );
            }
        };
        fetchCategories();
    }, []);

    // Load data from API
    const fetchProducts = useCallback(async () => {
        const cacheKey = JSON.stringify(filters);

        if (!window.__posProductCache) window.__posProductCache = {};

        if (window.__posProductCache[cacheKey]) {
            setProducts(window.__posProductCache[cacheKey]);
            setLoading(false);
        } else {
            setLoading(true);
        }

        try {
            setLoadError(null);
            const response = await axios.get('/api/v1/admin/pos/products', {
                params: {
                    name: filters.name,
                    attribute: filters.attribute,
                    code: filters.code,
                    category:
                        filters.categories.length > 0
                            ? filters.categories.join(',')
                            : '',
                    in_stock:
                        filters.stockStatus === 'in-stock'
                            ? 1
                            : filters.stockStatus === 'out-of-stock'
                              ? 0
                              : '',
                    per_page: 100,
                },
            });
            window.__posProductCache[cacheKey] = response.data.data;
            setProducts(response.data.data);
        } catch (err) {
            console.error('Failed to fetch products');
            // The list is what the till sells from, so a failed fetch has to say
            // so: an empty grid with the "nothing matches" copy tells the cashier
            // the shop has no stock, which is a different and worse message.
            setLoadError(
                err.response?.data?.message ||
                    'The catalogue did not load. Your filters may not be applied.'
            );
        } finally {
            setLoading(false);
        }
    }, [filters]);

    const isFirstMount = useRef(true);

    useEffect(() => {
        if (isFirstMount.current) {
            fetchProducts();
            isFirstMount.current = false;
        } else {
            const timer = setTimeout(() => {
                fetchProducts();
            }, 250); // Reduced debounce for snappier searching
            return () => clearTimeout(timer);
        }
    }, [fetchProducts]);

    const clearAll = useCallback(() => {
        setFilters({
            categories: [],
            stockStatus: 'all',
            name: '',
            attribute: '',
            code: '',
        });
        setSelectedProducts(new Map());
    }, []);

    const toggleSelect = useCallback((product) => {
        setSelectedProducts((prevSelected) => {
            const newSelected = new Map(prevSelected);
            if (newSelected.has(product.id)) {
                newSelected.delete(product.id);
            } else {
                newSelected.set(product.id, product);
            }
            return newSelected;
        });
    }, []);

    const handleBatchAdd = () => {
        addItems(Array.from(selectedProducts.values()));
        setSelectedProducts(new Map());
        if (onSearchClick) onSearchClick();
    };

    const allSelected =
        selectedProducts.size === products.length && products.length > 0;

    return (
        <div className="flex h-full w-full flex-col overflow-hidden border border-border bg-background">
            {/* Header */}
            <div className="sticky top-0 z-30 shrink-0 border-b border-border bg-card px-5 py-4">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7a5c40] dark:text-[#b18a62]">
                            Catalogue
                        </p>
                        <h1 className="mt-1.5 font-serif text-[24px] leading-none text-foreground">
                            Find a product
                        </h1>
                    </div>
                    <p className="pb-1 text-[11.5px] tabular-nums text-muted-foreground">
                        {products.length} shown
                    </p>
                </div>
            </div>

            {/* Main Area */}
            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar Filter Hub */}
                <div className="h-full w-[300px] shrink-0 overflow-hidden border-r border-border">
                    <FilterPanel
                        filters={filters}
                        categories={categories}
                        onChange={setFilters}
                        totalResults={products.length}
                    />
                </div>

                <div className="flex h-full flex-1 flex-col bg-background">
                    {/* List Header */}
                    <div className="sticky top-0 z-20 flex shrink-0 items-center border-b border-border bg-secondary">
                        <div className="flex w-16 items-center justify-center border-r border-border py-2.5">
                            <button
                                onClick={() => {
                                    if (allSelected) {
                                        setSelectedProducts(new Map());
                                    } else {
                                        const next = new Map();
                                        products.forEach((p) =>
                                            next.set(p.id, p)
                                        );
                                        setSelectedProducts(next);
                                    }
                                }}
                                aria-label={
                                    allSelected
                                        ? 'Clear selection'
                                        : 'Select all'
                                }
                                className={`grid h-4 w-4 place-items-center border transition-colors duration-150 ${
                                    allSelected
                                        ? 'border-primary bg-primary'
                                        : 'border-border hover:border-foreground/40'
                                }`}
                            >
                                {allSelected && (
                                    <Check
                                        size={10}
                                        strokeWidth={3}
                                        className="text-primary-foreground"
                                    />
                                )}
                            </button>
                        </div>
                        <div
                            className={`w-32 border-r border-border px-4 py-2.5 ${MICRO}`}
                        >
                            Status
                        </div>
                        <div
                            className={`w-40 border-r border-border px-4 py-2.5 ${MICRO}`}
                        >
                            SKU
                        </div>
                        <div
                            className={`flex-1 border-r border-border px-4 py-2.5 ${MICRO}`}
                        >
                            Product name
                        </div>
                        <div
                            className={`w-24 border-r border-border px-3 py-2.5 text-center ${MICRO}`}
                        >
                            In stock
                        </div>
                        <div className={`w-32 px-4 py-2.5 text-right ${MICRO}`}>
                            Price
                        </div>
                    </div>

                    <div className="attire-scrollbar relative flex-1 overflow-y-auto">
                        {loadError && (
                            <Notice
                                tone="error"
                                className="m-4"
                                onRetry={fetchProducts}
                                retryLabel="Reload"
                            >
                                {loadError}
                            </Notice>
                        )}

                        {loading && products.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center gap-4">
                                <LumaSpin size="lg" />
                                <p className={MICRO}>Loading the catalogue</p>
                            </div>
                        ) : products.length === 0 && !loadError ? (
                            <div className="flex h-full flex-col items-center justify-center p-12 text-center">
                                <Activity
                                    size={28}
                                    strokeWidth={1.4}
                                    className="text-muted-foreground/40"
                                />
                                <p className="mt-4 text-[15px] text-foreground">
                                    Nothing matches
                                </p>
                                <p className="mt-1.5 max-w-[300px] text-[12.5px] leading-relaxed text-muted-foreground">
                                    Every filter is applied at once. Loosen one
                                    and the list comes back.
                                </p>
                                <button
                                    onClick={clearAll}
                                    className="mt-5 h-9 border border-border px-4 text-[10.5px] uppercase tracking-[0.14em] text-foreground transition-colors duration-150 hover:bg-secondary"
                                >
                                    Clear all filters
                                </button>
                            </div>
                        ) : (
                            <div>
                                {(isAnimating
                                    ? products.slice(0, 10)
                                    : products
                                ).map((product) => (
                                    <ProductLogRow
                                        key={product.id}
                                        product={product}
                                        isSelected={selectedProducts.has(
                                            product.id
                                        )}
                                        onToggleSelect={toggleSelect}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Selection bar, in the flow */}
                    {selectedProducts.size > 0 && (
                        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border bg-secondary px-4 py-2.5">
                            <p className="text-[11.5px] tabular-nums text-foreground">
                                {selectedProducts.size} item
                                {selectedProducts.size !== 1 ? 's' : ''}{' '}
                                selected
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() =>
                                        setSelectedProducts(new Map())
                                    }
                                    className="h-9 border border-border px-3 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                >
                                    Clear
                                </button>
                                <button
                                    onClick={handleBatchAdd}
                                    className="h-9 bg-primary px-4 text-[10.5px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                                >
                                    Add to order
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ProductCatalog;
