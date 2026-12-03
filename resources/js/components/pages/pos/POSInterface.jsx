import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Zap, X } from 'lucide-react';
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

    return (
        <div className="relative flex h-full w-full flex-1 flex-col overflow-hidden md:flex-row">
            {/* Left Column: Product Selection & Services */}
            <div className="relative flex flex-1 flex-col overflow-hidden border-r border-border">
                {/* Active Order Ledger - Main Workspace */}
                <div className="flex-1 overflow-hidden">
                    <OrderLedger onSearchClick={() => setIsSearchOpen(true)} />
                </div>

                {/* Quick access sits in the flow, not floating over the ledger */}
                {!isServiceOpen && (
                    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-card px-4 py-2">
                        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                            Services & quick items
                        </p>
                        <button
                            onClick={() => setIsServiceOpen(true)}
                            className="inline-flex h-8 items-center gap-1.5 border border-border px-3 text-[10px] uppercase tracking-[0.14em] text-foreground transition-colors duration-150 hover:bg-secondary"
                        >
                            <Zap size={12} strokeWidth={1.8} />
                            Quick access
                        </button>
                    </div>
                )}

                {/* Quick Services - in-flow panel over the ledger column */}
                {isServiceOpen && (
                    <div className="absolute inset-x-0 bottom-0 z-40 flex h-[450px] flex-col border-t border-border bg-background">
                        <div className="flex shrink-0 items-center justify-end border-b border-border px-2 py-1.5">
                            <button
                                onClick={() => setIsServiceOpen(false)}
                                aria-label="Close quick access"
                                className="grid h-7 w-7 place-items-center border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:text-foreground"
                            >
                                <X size={13} strokeWidth={1.8} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <QuickAccessDeck
                                onClose={() => setIsServiceOpen(false)}
                            />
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
