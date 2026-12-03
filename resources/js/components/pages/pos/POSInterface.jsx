import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Zap } from 'lucide-react';
import OrderLedger from './OrderLedger';
import InvoicePanel from './InvoicePanel';
import QuickAccessDeck from './QuickAccessDeck';
import { usePOS } from './POSContext';
import InvoiceHistoryPanel from './InvoiceHistoryPanel';
import ProductSearchModal from './ProductSearchModal';
import { useAdmin } from '../admin/AdminContext';

const POSInterface = () => {
    const { activeOutlet } = useAdmin();
    const {
        isHistoryOpen,
        setIsHistoryOpen,
        isServiceOpen,
        setIsServiceOpen,
        loadInvoiceIntoCart,
        cloneInvoiceIntoCart,
    } = usePOS();
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchParams, setSearchParams] = useSearchParams();

    // Check for invoice actions from Admin Dashboard
    useEffect(() => {
        const action = searchParams.get('action');
        const invoiceId = searchParams.get('invoice');

        if (action && invoiceId) {
            // StrictMode defense: check actual window URL before processing
            const currentUrl = new URL(window.location.href);
            if (currentUrl.searchParams.has('action')) {
                // Instantly strip it so the mirror mount doesn't see it
                currentUrl.searchParams.delete('action');
                currentUrl.searchParams.delete('invoice');
                window.history.replaceState({}, '', currentUrl.toString());

                axios
                    .get(`/api/v1/admin/pos/invoices/${invoiceId}`)
                    .then((res) => {
                        const invoiceData = res.data.data || res.data;
                        if (invoiceData) {
                            if (action === 'clone') {
                                cloneInvoiceIntoCart(invoiceData);
                            } else if (action === 'refund') {
                                loadInvoiceIntoCart(invoiceData);
                            }
                        }
                    })
                    .catch((err) =>
                        console.error('Failed to load invoice for action', err)
                    );
            }
        }
    }, [searchParams, cloneInvoiceIntoCart, loadInvoiceIntoCart]);

    // Preload Caches for Instant Catalog Search & Quick Access Deck
    useEffect(() => {
        const preloadData = async () => {
            try {
                // Preload Categories
                if (!window.__posCategoryCache) {
                    const catRes = await axios.get(
                        '/api/v1/admin/pos/products/categories'
                    );
                    window.__posCategoryCache = Array.isArray(catRes.data)
                        ? catRes.data
                        : Array.isArray(catRes.data?.data)
                          ? catRes.data.data
                          : [];
                }

                // Preload Products (Initial Empty Search)
                if (!window.__posProductCache) window.__posProductCache = {};

                const cacheKey = JSON.stringify({
                    categories: [],
                    stockStatus: 'all',
                    name: '',
                    attribute: '',
                    code: '',
                });

                if (!window.__posProductCache[cacheKey]) {
                    const prodRes = await axios.get(
                        '/api/v1/admin/pos/products',
                        {
                            params: {
                                name: '',
                                attribute: '',
                                code: '',
                                category: '',
                                in_stock: '',
                                per_page: 100,
                            },
                        }
                    );
                    window.__posProductCache[cacheKey] = prodRes.data.data;
                }

                // Preload Services
                if (!window.__posServiceCache) {
                    const serviceRes = await axios.get(
                        '/api/v1/admin/pos/products/services'
                    );
                    window.__posServiceCache = serviceRes.data;
                }
            } catch (err) {
                console.error('Failed to preload POS cache:', err);
            }
        };

        preloadData();
    }, []);

    // Global keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            // Only trigger if not already in an input
            if (
                e.key === '/' &&
                document.activeElement.tagName !== 'INPUT' &&
                document.activeElement.tagName !== 'TEXTAREA'
            ) {
                e.preventDefault();
                setIsSearchOpen(true);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Quick access: the trigger, the panel and the focus all live here, because
    // the button sits in the ledger header and the panel opens over the ledger.
    const quickAccessRef = useRef(null);

    useEffect(() => {
        if (!isServiceOpen) return;

        // Move the caret into the panel so a keyboard user is not left behind on
        // the ledger, and hand it back to the trigger when the panel closes.
        const frame = requestAnimationFrame(() => {
            // The panel, not its first button: the deck swaps a loading state for
            // the real list, which remounts the buttons and drops the caret.
            document
                .getElementById('quick-access-panel')
                ?.focus({ preventScroll: true });
        });

        return () => cancelAnimationFrame(frame);
    }, [isServiceOpen]);

    const closeQuickAccess = useCallback(() => {
        setIsServiceOpen(false);
        quickAccessRef.current?.focus({ preventScroll: true });
    }, [setIsServiceOpen]);

    const toggleQuickAccess = useCallback(() => {
        if (isServiceOpen) closeQuickAccess();
        else setIsServiceOpen(true);
    }, [isServiceOpen, closeQuickAccess, setIsServiceOpen]);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'F2') {
                e.preventDefault();
                toggleQuickAccess();
                return;
            }
            if (e.key === 'Escape' && isServiceOpen) {
                e.preventDefault();
                closeQuickAccess();
            }
        };

        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isServiceOpen, toggleQuickAccess, closeQuickAccess]);

    const quickAccessButton = (
        <button
            ref={quickAccessRef}
            type="button"
            onClick={toggleQuickAccess}
            aria-expanded={isServiceOpen}
            aria-controls="quick-access-panel"
            aria-keyshortcuts="F2"
            aria-label="Quick access: services and quick items"
            title="Services and quick items (F2)"
            className={`inline-flex h-[46px] items-center gap-2 border px-3.5 text-[10.5px] font-medium uppercase tracking-[0.14em] transition-colors duration-150 sm:px-4 ${
                isServiceOpen
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-foreground hover:border-foreground/35 hover:bg-secondary'
            }`}
        >
            <Zap size={13} strokeWidth={1.9} className="shrink-0" />
            <span className="hidden whitespace-nowrap sm:inline">Quick access</span>
            <span
                aria-hidden="true"
                className={`hidden shrink-0 text-[9px] tracking-[0.08em] lg:inline ${
                    isServiceOpen ? 'opacity-60' : 'text-muted-foreground'
                }`}
            >
                F2
            </span>
        </button>
    );

    return (
        <div className="relative flex h-full w-full flex-1 flex-col overflow-hidden md:flex-row">
            {/* Left Column: Product Selection & Services */}
            <div className="relative flex flex-1 flex-col overflow-hidden border-r border-border">
                {/* Active Order Ledger - Main Workspace */}
                <div className="flex-1 overflow-hidden">
                    <OrderLedger
                        onSearchClick={() => setIsSearchOpen(true)}
                        headerAction={quickAccessButton}
                    />
                </div>

                {/* The panel opens over the ledger column, from the bottom, and
                    keeps its own title and tabs so the trigger can stay short. */}
                {isServiceOpen && (
                    <div
                        id="quick-access-panel"
                        role="dialog"
                        aria-label="Services and quick items"
                        tabIndex={-1}
                        className="absolute inset-x-0 bottom-0 z-40 flex h-[450px] max-h-[calc(100%_-_72px)] flex-col border-t border-border bg-background outline-none"
                    >
                        {/* The deck carries its own title, tabs and Close, so this
                        wrapper adds nothing but height. */}
                        <div className="min-h-0 flex-1 overflow-hidden">
                            <QuickAccessDeck onClose={closeQuickAccess} />
                        </div>
                    </div>
                )}
            </div>

            {/* Right Column: Active Invoice & Checkout */}
            <div className="flex w-full flex-col overflow-hidden bg-background md:w-[400px] xl:w-[450px]">
                <InvoicePanel />
            </div>

            {/* Overlays */}
            {isHistoryOpen && (
                <InvoiceHistoryPanel
                    key="history-panel"
                    onClose={() => setIsHistoryOpen(false)}
                />
            )}

            {isSearchOpen && (
                <ProductSearchModal
                    key="product-search"
                    isOpen={isSearchOpen}
                    onClose={() => setIsSearchOpen(false)}
                />
            )}
        </div>
    );
};

export default POSInterface;
