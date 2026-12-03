import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Trash2, Plus, Minus, X, Undo2 } from 'lucide-react';
import { usePOS } from './POSContext';
import { useAdmin } from '../admin/AdminContext';
import axios from 'axios';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const NOTE_INPUT =
    'flex-1 border-0 border-b border-transparent bg-transparent p-0 text-[11.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/40 focus:border-border';
const SQUARE_ACTION =
    'grid h-8 w-8 place-items-center border border-transparent text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive';

// --- Inline Quick Search Bar ---
const InlineSearch = ({ onSearchClick, addItem }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [searchFailed, setSearchFailed] = useState(false);
    const inputRef = useRef(null);
    const debounceRef = useRef(null);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const searchProducts = useCallback(
        async (q) => {
            // Clear any pending timeout immediately to prevent stale queries from executing
            clearTimeout(debounceRef.current);

            if (!q || q.trim().length < 1) {
                setResults([]);
                setIsOpen(false);
                return;
            }
            const trimmed = q.trim();

            // 1. Cache-first: instant client-side filter from preloaded cache
            const cacheKey = JSON.stringify({
                categories: [],
                stockStatus: 'all',
                name: '',
                attribute: '',
                code: '',
            });
            const cached = window.__posProductCache?.[cacheKey];
            if (cached && cached.length > 0) {
                const lower = trimmed.toLowerCase();
                const matched = cached
                    .filter(
                        (p) =>
                            p.name?.toLowerCase().includes(lower) ||
                            p.sku?.toLowerCase().includes(lower) ||
                            p.barcode?.toLowerCase().includes(lower) ||
                            p.display_name?.toLowerCase().includes(lower)
                    )
                    .slice(0, 8);
                setResults(matched);
                setIsOpen(matched.length > 0);

                // Exact SKU or Barcode match → auto-add and clear
                const exactMatch = cached.find(
                    (p) =>
                        p.sku?.toLowerCase() === lower ||
                        p.barcode?.toLowerCase() === lower
                );
                if (exactMatch) {
                    addItem(exactMatch);
                    setQuery('');
                    setResults([]);
                    setIsOpen(false);
                    return;
                }
            }

            // 2. Debounced API fallback
            debounceRef.current = setTimeout(async () => {
                // Guard: check if input has been cleared since the timeout was scheduled
                if (!inputRef.current?.value?.trim()) {
                    setResults([]);
                    setIsOpen(false);
                    return;
                }

                setIsLoading(true);
                try {
                    const res = await axios.get('/api/v1/admin/pos/products', {
                        params: { search: trimmed, per_page: 8 },
                    });

                    // Guard: check if input was cleared while the request was in flight
                    if (!inputRef.current?.value?.trim()) {
                        setResults([]);
                        setIsOpen(false);
                        return;
                    }

                    const data = res.data?.data || res.data || [];

                    // Exact SKU or Barcode match in API results → auto-add and clear!
                    const exactMatch = data.find(
                        (p) =>
                            p.sku?.toLowerCase() === trimmed.toLowerCase() ||
                            p.barcode?.toLowerCase() === trimmed.toLowerCase()
                    );
                    if (exactMatch) {
                        addItem(exactMatch);
                        setQuery('');
                        setResults([]);
                        setIsOpen(false);
                        return;
                    }

                    setResults(data);
                    setIsOpen(data.length > 0);
                    setSearchFailed(false);
                } catch (e) {
                    console.error('Inline search failed', e);
                    // The previous matches must not stay under a new term, and a
                    // silent failure here looks exactly like "no such product".
                    setResults([]);
                    setIsOpen(false);
                    setSearchFailed(true);
                } finally {
                    setIsLoading(false);
                }
            }, 220);
        },
        [addItem]
    );

    const handleChange = (e) => {
        const val = e.target.value;
        setQuery(val);
        if (!val || val.trim().length < 1) {
            setResults([]);
            setIsOpen(false);
            clearTimeout(debounceRef.current);
            return;
        }
        searchProducts(val);
    };

    const handleSelect = (product) => {
        addItem(product);
        setQuery('');
        setResults([]);
        setIsOpen(false);
        inputRef.current?.focus();
    };

    const handleClear = () => {
        setQuery('');
        setResults([]);
        setIsOpen(false);
        inputRef.current?.focus();
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            if (results.length > 0) {
                const lower = query.trim().toLowerCase();
                const exactMatch =
                    results.find(
                        (p) =>
                            p.sku?.toLowerCase() === lower ||
                            p.barcode?.toLowerCase() === lower
                    ) || results[0];
                handleSelect(exactMatch);
            }
        }
    };

    return (
        <div ref={containerRef} className="relative w-full">
            <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                size={15}
                strokeWidth={1.8}
            />
            <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={() => query && results.length > 0 && setIsOpen(true)}
                placeholder="Scan or search product name or code"
                className="h-[46px] w-full border border-border bg-card pl-10 pr-24 text-[13px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/60 focus:border-foreground/30"
            />
            <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
                {query && (
                    <button
                        onClick={handleClear}
                        aria-label="Clear search"
                        className="grid h-8 w-8 place-items-center border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:text-foreground"
                    >
                        <X size={13} strokeWidth={1.8} />
                    </button>
                )}
                <button
                    onClick={onSearchClick}
                    title="Open the full catalogue"
                    className="grid h-8 w-8 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                >
                    <Search size={14} strokeWidth={1.8} />
                </button>
            </div>

            {searchFailed && (
                <div
                    role="alert"
                    className="absolute left-0 right-0 top-full z-50 mt-px border border-border border-l-2 border-l-destructive bg-card px-3 py-2 text-[11.5px] text-foreground"
                >
                    Search did not answer, so this is not proof the piece is
                    missing. Type the code again, or open the full catalogue.
                </div>
            )}

            {isOpen && (
                <div className="absolute left-0 right-0 top-full z-50 mt-px border border-border bg-card shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]">
                    {results.map((product) => (
                        <button
                            key={product.id}
                            onClick={() => handleSelect(product)}
                            className="group/row flex w-full items-center gap-3 border-b border-border px-4 py-2.5 text-left last:border-0 hover:bg-secondary"
                        >
                            <span
                                aria-hidden
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                    product.stock_qty > 0
                                        ? 'bg-foreground/40'
                                        : 'bg-destructive'
                                }`}
                            />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] text-foreground">
                                    {product.display_name || product.name}
                                </span>
                                <span className="mt-0.5 block font-mono text-[11px] text-muted-foreground">
                                    {product.sku}
                                </span>
                            </span>
                            <span className="shrink-0 text-right">
                                <span className="block font-mono text-[13px] tabular-nums text-foreground">
                                    $
                                    {parseFloat(product.price).toLocaleString()}
                                </span>
                                <span
                                    className={`mt-0.5 block text-[9.5px] uppercase tracking-[0.14em] ${
                                        product.stock_qty > 0
                                            ? 'text-muted-foreground'
                                            : 'text-destructive'
                                    }`}
                                >
                                    {product.stock_qty > 0
                                        ? `${product.stock_qty} left`
                                        : 'out of stock'}
                                </span>
                            </span>
                            <Plus
                                size={13}
                                strokeWidth={1.8}
                                className="shrink-0 text-muted-foreground/50"
                            />
                        </button>
                    ))}
                    {isLoading && results.length === 0 && (
                        <p className={`px-4 py-3 text-center ${MICRO}`}>
                            Searching
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

const OrderLedger = ({ onSearchClick, headerAction }) => {
    const {
        activeTab,
        updateQty,
        removeItem,
        addItem,
        updateItemDiscount,
        updateItemPrice,
        updateItemAttribute,
        selectAllRefundItems,
    } = usePOS();
    const { activeOutlet, OUTLET_CONFIG } = useAdmin();
    const outletData = OUTLET_CONFIG?.[activeOutlet] || {
        label: 'Attire Lounge',
    };
    const isRefund = activeTab.isRefundMode;

    const items = activeTab.cartItems.filter((item) => !item.is_service);
    const serviceItems = activeTab.cartItems.filter((item) => item.is_service);

    return (
        <div className="flex h-full flex-1 flex-col overflow-hidden bg-background">
            {/* Header Area */}
            <div
                className={`sticky top-0 z-20 shrink-0 border-b bg-background px-4 py-3 ${
                    isRefund ? 'border-b-destructive/40' : 'border-border'
                }`}
            >
                {isRefund ? (
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center border border-destructive/40 text-destructive">
                                <Undo2 size={15} strokeWidth={1.8} />
                            </span>
                            <span className="block">
                                <span className="block text-[13px] text-foreground">
                                    Refund selection
                                </span>
                                <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                                    Pick the items coming back from invoice #
                                    {activeTab.originalInvoice?.invoice_number}
                                </span>
                            </span>
                        </div>

                        <button
                            onClick={selectAllRefundItems}
                            className="inline-flex h-9 shrink-0 items-center gap-2 border border-destructive/40 px-4 text-[10.5px] uppercase tracking-[0.16em] text-destructive transition-colors duration-150 hover:bg-secondary"
                        >
                            <Plus
                                size={13}
                                strokeWidth={1.8}
                                className="rotate-45"
                            />
                            Select all items
                        </button>
                    </div>
                ) : (
                    <div className="flex items-stretch gap-2">
                        <div className="min-w-0 flex-1">
                            <InlineSearch
                                onSearchClick={onSearchClick}
                                addItem={addItem}
                            />
                        </div>
                        {headerAction && (
                            <div className="shrink-0">{headerAction}</div>
                        )}
                    </div>
                )}
            </div>

            {/* Active Order Ledger */}
            <div className="attire-scrollbar flex-1 overflow-y-auto">
                {activeTab.cartItems.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center p-10">
                        <img
                            src={
                                outletData.logo ||
                                'https://bucket-production-4ca0.up.railway.app/product-assets/uploads/asset/ALO.png'
                            }
                            alt={outletData.label || 'Attire Lounge'}
                            className="h-auto w-40 opacity-70"
                        />
                    </div>
                ) : (
                    <table className="w-full border-collapse text-left">
                        <thead className="sticky top-0 z-10 border-b border-border bg-card">
                            <tr>
                                <th className={`w-12 py-3 pl-6 pr-2 ${MICRO}`}>
                                    #
                                </th>
                                <th className={`w-36 px-4 py-3 ${MICRO}`}>
                                    SKU
                                </th>
                                <th className={`px-4 py-3 ${MICRO}`}>
                                    Product name
                                </th>
                                <th
                                    className={`w-40 px-4 py-3 text-center ${MICRO}`}
                                >
                                    Qty
                                </th>
                                <th
                                    className={`w-32 px-4 py-3 text-right ${MICRO}`}
                                >
                                    Unit price
                                </th>
                                <th className={`w-[180px] px-4 py-3 ${MICRO}`}>
                                    Discount
                                </th>
                                <th
                                    className={`w-32 px-4 py-3 text-right ${MICRO}`}
                                >
                                    Total
                                </th>
                                <th className={`w-16 px-4 py-3 ${MICRO}`} />
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, index) => {
                                const rowTotal =
                                    item.unit_price * item.quantity;
                                const discountAmount =
                                    item.discount_type === 'percentage'
                                        ? rowTotal * (item.discount_value / 100)
                                        : item.discount_type === 'price'
                                          ? item.discount_value
                                          : 0;
                                const finalTotal = Math.max(
                                    0,
                                    rowTotal - discountAmount
                                );
                                const hasDiscount = item.discount_value > 0;

                                return (
                                    <tr
                                        key={item.cart_item_id}
                                        className={`group border-b border-border align-top transition-colors duration-150 ${
                                            item.is_fully_refunded
                                                ? 'pointer-events-none opacity-40'
                                                : 'hover:bg-secondary'
                                        }`}
                                    >
                                        <td className="py-3.5 pl-6 pr-2 font-mono text-[11.5px] tabular-nums text-muted-foreground/70">
                                            {String(index + 1).padStart(2, '0')}
                                        </td>
                                        <td className="truncate px-4 py-3.5 font-mono text-[11.5px] uppercase tracking-wide text-muted-foreground">
                                            {item.product_sku || 'N/A'}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-[14.5px] leading-tight text-foreground">
                                                        {item.product_name}
                                                    </span>
                                                    {item.is_fully_refunded && (
                                                        <span className="border border-destructive/40 px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.14em] text-destructive">
                                                            Fully refunded
                                                        </span>
                                                    )}
                                                    {!item.is_fully_refunded &&
                                                        item.past_refunded_qty >
                                                            0 && (
                                                            <span className="border border-border px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                                                                {
                                                                    item.past_refunded_qty
                                                                }{' '}
                                                                returned
                                                            </span>
                                                        )}
                                                </div>
                                                {item.product_variant && (
                                                    <span className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
                                                        {String(
                                                            item.product_variant
                                                        )
                                                            .replace(/^-/, '')
                                                            .trim()}
                                                    </span>
                                                )}

                                                {/* Item Note */}
                                                {!isRefund && (
                                                    <div className="mt-0.5 flex items-center gap-2">
                                                        <span className="text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
                                                            Note
                                                        </span>
                                                        <input
                                                            type="text"
                                                            placeholder="Add a note"
                                                            value={
                                                                item.note || ''
                                                            }
                                                            onChange={(e) =>
                                                                updateItemAttribute(
                                                                    item.cart_item_id,
                                                                    'note',
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                            className={
                                                                NOTE_INPUT
                                                            }
                                                        />
                                                    </div>
                                                )}

                                                {(item.gift_wrap ||
                                                    item.total_original_qty >
                                                        0) && (
                                                    <div className="flex items-center gap-2">
                                                        {item.gift_wrap && (
                                                            <span className="border border-border px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                                                                Gift wrap
                                                            </span>
                                                        )}
                                                        {item.total_original_qty >
                                                            0 && (
                                                            <span className="text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
                                                                Original order:{' '}
                                                                {
                                                                    item.total_original_qty
                                                                }{' '}
                                                                units
                                                            </span>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Caffeine Customizations */}
                                                {activeOutlet === 'caffeine' &&
                                                    !isRefund && (
                                                        <div className="mt-2 flex flex-col gap-1.5">
                                                            <div className="flex items-center gap-2">
                                                                <span className="w-10 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                                                                    Sugar
                                                                </span>
                                                                <div className="flex gap-px">
                                                                    {[
                                                                        '100%',
                                                                        '75%',
                                                                        '50%',
                                                                        '25%',
                                                                        '0%',
                                                                    ].map(
                                                                        (
                                                                            lvl
                                                                        ) => (
                                                                            <button
                                                                                key={
                                                                                    lvl
                                                                                }
                                                                                onClick={() =>
                                                                                    updateItemAttribute(
                                                                                        item.cart_item_id,
                                                                                        'sugar_level',
                                                                                        lvl
                                                                                    )
                                                                                }
                                                                                className={`px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors duration-150 ${
                                                                                    (item.sugar_level ||
                                                                                        '100%') ===
                                                                                    lvl
                                                                                        ? 'bg-primary text-primary-foreground'
                                                                                        : 'border border-border text-muted-foreground hover:border-foreground/30'
                                                                                }`}
                                                                            >
                                                                                {
                                                                                    lvl
                                                                                }
                                                                            </button>
                                                                        )
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="w-10 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
                                                                    Milk
                                                                </span>
                                                                <div className="flex gap-px">
                                                                    {[
                                                                        'None',
                                                                        'Oat',
                                                                        'soy',
                                                                        'coconut',
                                                                    ].map(
                                                                        (
                                                                            mlk
                                                                        ) => (
                                                                            <button
                                                                                key={
                                                                                    mlk
                                                                                }
                                                                                onClick={() =>
                                                                                    updateItemAttribute(
                                                                                        item.cart_item_id,
                                                                                        'milk_type',
                                                                                        mlk
                                                                                    )
                                                                                }
                                                                                className={`px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] transition-colors duration-150 ${
                                                                                    (item.milk_type ||
                                                                                        'Oat') ===
                                                                                    mlk
                                                                                        ? 'bg-primary text-primary-foreground'
                                                                                        : 'border border-border text-muted-foreground hover:border-foreground/30'
                                                                                }`}
                                                                            >
                                                                                {
                                                                                    mlk
                                                                                }
                                                                            </button>
                                                                        )
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="mx-auto flex w-28 items-center border border-border">
                                                <button
                                                    onClick={() =>
                                                        updateQty(
                                                            item.cart_item_id,
                                                            -1
                                                        )
                                                    }
                                                    aria-label="Decrease quantity"
                                                    className="grid h-8 w-8 shrink-0 place-items-center text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
                                                >
                                                    <Minus
                                                        size={13}
                                                        strokeWidth={1.8}
                                                    />
                                                </button>
                                                <span className="flex-1 text-center font-mono text-[14px] tabular-nums text-foreground">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    onClick={() =>
                                                        updateQty(
                                                            item.cart_item_id,
                                                            1
                                                        )
                                                    }
                                                    aria-label="Increase quantity"
                                                    className="grid h-8 w-8 shrink-0 place-items-center text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
                                                >
                                                    <Plus
                                                        size={13}
                                                        strokeWidth={1.8}
                                                    />
                                                </button>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="ml-auto flex w-fit items-center border border-border transition-colors duration-150 focus-within:border-foreground/30">
                                                <span className="grid h-8 w-6 shrink-0 place-items-center font-mono text-[11.5px] text-muted-foreground">
                                                    $
                                                </span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={item.unit_price}
                                                    onChange={(e) => {
                                                        const val =
                                                            e.target.value ===
                                                            ''
                                                                ? 0
                                                                : Math.max(
                                                                      0,
                                                                      parseFloat(
                                                                          e
                                                                              .target
                                                                              .value
                                                                      )
                                                                  );
                                                        updateItemPrice(
                                                            item.cart_item_id,
                                                            val
                                                        );
                                                    }}
                                                    className="h-8 w-16 bg-transparent pr-2 text-right font-mono text-[13px] tabular-nums text-foreground outline-none [appearance:textfield]"
                                                />
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex w-fit items-center border border-border">
                                                <button
                                                    onClick={() => {
                                                        const newType =
                                                            item.discount_type ===
                                                            'percentage'
                                                                ? 'price'
                                                                : 'percentage';
                                                        updateItemDiscount(
                                                            item.cart_item_id,
                                                            newType,
                                                            item.discount_value
                                                        );
                                                    }}
                                                    title={
                                                        item.discount_type ===
                                                        'percentage'
                                                            ? 'Switch to a fixed amount'
                                                            : 'Switch to a percentage'
                                                    }
                                                    className={`grid h-8 w-8 shrink-0 place-items-center font-mono text-[12px] transition-colors duration-150 ${
                                                        hasDiscount
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                                                    }`}
                                                >
                                                    {item.discount_type ===
                                                    'percentage'
                                                        ? '%'
                                                        : '$'}
                                                </button>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    placeholder="0"
                                                    value={
                                                        item.discount_value ||
                                                        ''
                                                    }
                                                    onChange={(e) => {
                                                        const val = Math.max(
                                                            0,
                                                            parseFloat(
                                                                e.target.value
                                                            ) || 0
                                                        );
                                                        updateItemDiscount(
                                                            item.cart_item_id,
                                                            item.discount_type ||
                                                                'percentage',
                                                            val
                                                        );
                                                    }}
                                                    className={`h-8 w-14 bg-transparent text-left font-mono text-[13px] tabular-nums outline-none [appearance:textfield] ${
                                                        hasDiscount
                                                            ? 'text-foreground'
                                                            : 'text-muted-foreground/60 focus:text-foreground'
                                                    }`}
                                                />
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap border-l border-border px-4 py-3.5 text-right font-mono text-[15px] tabular-nums text-foreground">
                                            ${finalTotal.toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3.5 text-center">
                                            <button
                                                onClick={() =>
                                                    removeItem(
                                                        item.cart_item_id
                                                    )
                                                }
                                                aria-label={`Remove ${item.product_name}`}
                                                className={SQUARE_ACTION}
                                            >
                                                <Trash2
                                                    size={14}
                                                    strokeWidth={1.8}
                                                />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}

                            {/* Service Add-ons Section Divider */}
                            {serviceItems.length > 0 && (
                                <tr className="border-y border-border bg-secondary">
                                    <td
                                        colSpan={8}
                                        className="px-6 py-2 text-[10px] font-medium uppercase tracking-[0.22em] text-primary"
                                    >
                                        Add-on services
                                    </td>
                                </tr>
                            )}

                            {serviceItems.map((item) => (
                                <tr
                                    key={item.cart_item_id}
                                    className="group border-b border-border align-top transition-colors duration-150 hover:bg-secondary"
                                >
                                    <td className="py-3.5 pl-6 pr-2 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
                                        Add
                                    </td>
                                    <td className="truncate px-4 py-3.5 font-mono text-[11.5px] uppercase tracking-wide text-muted-foreground">
                                        {item.product_sku || 'N/A'}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[14.5px] leading-tight text-foreground">
                                                {item.product_name}
                                            </span>
                                            <span className="text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
                                                Service add-on
                                            </span>

                                            {/* Service Item Note */}
                                            <div className="mt-0.5 flex items-center gap-2">
                                                <span className="text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
                                                    Note
                                                </span>
                                                <input
                                                    type="text"
                                                    placeholder="Add a note"
                                                    value={item.note || ''}
                                                    onChange={(e) =>
                                                        updateItemAttribute(
                                                            item.cart_item_id,
                                                            'note',
                                                            e.target.value
                                                        )
                                                    }
                                                    className={NOTE_INPUT}
                                                />
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3.5 text-center">
                                        <span className="inline-block border border-border px-2 py-0.5 font-mono text-[12px] tabular-nums text-muted-foreground">
                                            1
                                        </span>
                                    </td>
                                    <td className="px-4 py-3.5 text-right font-mono text-[13px] tabular-nums text-muted-foreground">
                                        $
                                        {parseFloat(
                                            item.unit_price
                                        ).toLocaleString()}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <span className="text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
                                            Fixed price
                                        </span>
                                    </td>
                                    <td className="border-l border-border px-4 py-3.5 text-right font-mono text-[15px] tabular-nums text-foreground">
                                        $
                                        {parseFloat(
                                            item.unit_price
                                        ).toLocaleString()}
                                    </td>
                                    <td className="px-4 py-3.5 text-center">
                                        <button
                                            onClick={() =>
                                                removeItem(item.cart_item_id)
                                            }
                                            aria-label={`Remove ${item.product_name}`}
                                            className={SQUARE_ACTION}
                                        >
                                            <Trash2
                                                size={14}
                                                strokeWidth={1.8}
                                            />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default OrderLedger;
