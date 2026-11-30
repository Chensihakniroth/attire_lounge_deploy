// resources/js/components/AdminApp.tsx
import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';

// Initialize QueryClient
const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: 1,
            staleTime: 5 * 60 * 1000,
        },
    },
});

// Components
import AdminLoadingSpinner from './common/AdminLoadingSpinner.jsx';
import { AdminProvider } from './pages/admin/AdminContext';
import { ThemeProvider } from './pages/admin/ThemeContext';
import { ToastProvider } from './ui/toast';
import { ConfirmProvider } from './ui/confirm-dialog';
import { isSafari } from '../helpers/browserUtils.js';

/**
 * iOS/Safari: mark <body> so the Safari optimization rules in app.css
 * actually apply to the admin panel (they were only ever set by the
 * storefront app — without this, blurred glows + backdrop-filters run at
 * full cost on iPhone and the main thread janks, which makes iOS drop
 * touch events → "freeze / can't tap the top bar").
 */
function ApplySafariMode() {
    useEffect(() => {
        if (typeof document !== 'undefined') {
            document.body.setAttribute('data-safari', isSafari().toString());
        }
    }, []);
    return null;
}

const RealtimeAdminUpdater: React.FC = () => {
    useEffect(() => {
        if (typeof window !== 'undefined' && window.Echo) {
            console.log('%c📡 [AdminApp] Real-time ready', 'color: #d4af37; font-weight: bold;');
            
            // Scope invalidation to the queries each event actually affects.
            // A bare invalidateQueries() refetched all ~24 queries on every
            // event, so one stock tick refetched the entire admin panel.
            const EVENT_QUERY_KEYS: Record<string, string[]> = {
                'appointment.created': ['admin-appointments', 'admin-stats'],
                'appointment.status-updated': ['admin-appointments', 'admin-stats'],
                'gift-request.created': ['admin-gift-requests', 'admin-stats'],
                'collection.updated': ['admin-collections'],
                'product.updated': ['admin-pos-products', 'admin-shoes', 'seo-products', 'admin-stats'],
                'stock.updated': ['admin-pos-products', 'admin-shoes', 'admin-drinks', 'outOfStockItems', 'giftItems', 'giftItemsPublic'],
                'stock.changed': ['admin-pos-products', 'admin-shoes', 'admin-drinks', 'admin-stats'],
            };

            const handleUpdate = (type: string) => {
                console.log(`%c[RT] ${type}`, 'color: #00cc88;');
                const eventName = type.split(':').pop() ?? type;
                const keys = EVENT_QUERY_KEYS[eventName];
                if (keys?.length) {
                    keys.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
                } else {
                    // Unknown event — fall back to a full refresh rather than
                    // silently showing stale data.
                    queryClient.invalidateQueries();
                }
            };

            const channels = [
                {
                    name: 'admin-notifications',
                    events: [
                        '.appointment.created',
                        '.appointment.status-updated',
                        '.gift-request.created',
                        '.collection.updated',
                        '.product.updated',
                        '.stock.updated',
                        '.stock.changed',
                    ]
                }
            ];

            channels.forEach(ch => {
                const echoChannel = window.Echo.channel(ch.name);
                ch.events.forEach(event => {
                    const eventName = event.startsWith('.') ? event.substring(1) : event;
                    echoChannel.listen(event, () => handleUpdate(`${ch.name}:${eventName}`));
                });
            });

            return () => {
                window.Echo.leave('admin-notifications');
            };
        }
    }, []);

    return null;
};

// Retry a lazy import by doing a full page reload (re-fetches assets and clears
// any stale chunks). The retry count is persisted in localStorage but RESET on
// success, so a transient failure during a rebuild can never permanently brick
// the page. A previously-stuck 'true' value also parses back to 0. After
// `maxRetries` reloads it throws, so the error surface shows instead of looping.
const lazyWithRetry = (componentImport, maxRetries = 2) =>
    lazy(async () => {
        const retryKey = 'admin-page-has-been-force-refreshed';
        const getRetries = () =>
            parseInt(window.localStorage.getItem(retryKey) || '0', 10) || 0;
        try {
            const component = await componentImport();
            window.localStorage.removeItem(retryKey);
            return component;
        } catch (error) {
            const retries = getRetries();
            if (retries < maxRetries) {
                window.localStorage.setItem(retryKey, String(retries + 1));
                window.location.reload();
                return new Promise(() => {}); // page unloads; never resolves
            }
            window.localStorage.removeItem(retryKey);
            throw error;
        }
    });

const Dashboard = lazyWithRetry(() => import('./dashboard.tsx'));
const AdminLogin = lazyWithRetry(() => import('./pages/admin/AdminLogin.jsx'));
const PrivateRoute = lazyWithRetry(() => import('./pages/admin/PrivateRoute.jsx'));
const AdminLayout = lazyWithRetry(() => import('./pages/admin/AdminLayout.jsx'));
const AuditLog = lazyWithRetry(() => import('./pages/admin/AuditLog.jsx'));
const NewsletterManager = lazyWithRetry(() => import('./pages/admin/NewsletterManager.jsx'));
const UserManager = lazyWithRetry(() => import('./pages/admin/UserManager.jsx'));
const ProfileEditor = lazyWithRetry(() => import('./pages/admin/ProfileEditor.jsx'));
const CustomerProfileManager = lazyWithRetry(() => import('./pages/admin/CustomerProfileManager.jsx'));
const CustomerProfileDetail = lazyWithRetry(() => import('./pages/admin/CustomerProfileDetail.jsx'));
const AppointmentManager = lazyWithRetry(() => import('./pages/admin/AppointmentManager.jsx'));
const CustomizeGiftManager = lazyWithRetry(() => import('./pages/admin/CustomizeGiftManager.jsx'));
const ProductManager = lazyWithRetry(() => import('./pages/admin/ProductManager.jsx'));
const CollectionManager = lazyWithRetry(() => import('./pages/admin/CollectionManager.jsx'));
const ProductEditor = lazyWithRetry(() => import('./pages/admin/ProductEditor.jsx'));
const BulkProductEditor = lazyWithRetry(() => import('./pages/admin/BulkProductEditor.jsx'));
const InventoryManager = lazyWithRetry(() => import('./pages/admin/InventoryManager.jsx'));
const SEOManager = lazyWithRetry(() => import('./pages/admin/SEOManager.jsx'));
const AlteringManager = lazyWithRetry(() => import('./pages/admin/AlteringManager.jsx'));
const PromocodeManager = lazyWithRetry(() => import('./pages/admin/PromocodeManager.jsx'));
const POSLayout = lazyWithRetry(() => import('./pages/pos/POSLayout.jsx'));
const POSInterface = lazyWithRetry(() => import('./pages/pos/POSInterface.jsx'));
const SalesHistoryManager = lazyWithRetry(() => import('./pages/admin/SalesHistoryManager.jsx'));
const PosProductManager = lazyWithRetry(() => import('./pages/admin/PosProductManager.jsx'));
const DrinkManager = lazyWithRetry(() => import('./pages/admin/DrinkManager.jsx'));
const ShoeManager = lazyWithRetry(() => import('./pages/admin/ShoeManager.jsx'));
const OrderManager = lazyWithRetry(() => import('./pages/admin/OrderManager.jsx'));
const SyncPos = lazyWithRetry(() => import('./pages/admin/SyncPos.jsx'));
const DailyReportManager = lazyWithRetry(() => import('./pages/admin/DailyReportManager.jsx'));
const AiAgentChat = lazyWithRetry(() => import('./pages/admin/AiAgentChat.jsx'));
// EfferdDashboard2 retired — new design is now the main /admin dashboard

// ─── Eager Chunk Preloader ─────────────────────────────────────────
// Pre-downloads JS chunks for high-traffic pages so navigation is instant
const preloadChunks = () => {
    const chunks = [
        () => import('./pages/admin/DrinkManager.jsx'),
        () => import('./pages/admin/ShoeManager.jsx'),
        () => import('./pages/admin/PosProductManager.jsx'),
        () => import('./pages/admin/SalesHistoryManager.jsx'),
        () => import('./pages/admin/DailyReportManager.jsx'),
        () => import('./pages/admin/ProductManager.jsx'),
        () => import('./pages/admin/CollectionManager.jsx'),
    ];
    chunks.forEach((load, i) => {
        setTimeout(() => load().catch(() => {}), 1000 + i * 300);
    });
};

const ChunkPreloader: React.FC = () => {
    useEffect(() => {
        if ('requestIdleCallback' in window) {
            (window as any).requestIdleCallback(preloadChunks);
        } else {
            setTimeout(preloadChunks, 2000);
        }
    }, []);
    return null;
};

const GlobalStyles = () => (
    <style dangerouslySetInnerHTML={{ __html: `
        *::-webkit-scrollbar { display: none !important; }
        * { -ms-overflow-style: none !important; scrollbar-width: none !important; }
        
        /* Only apply default shadows on the dashboard page */
        #admin-root main.dashboard-page [class*="rounded-"]:not(.flat-card):not(.shadow-none), 
        #admin-root main.dashboard-page [class*="border-"]:not(.flat-card):not(.shadow-none),
        #admin-root main.dashboard-page button:not(.flat-button):not(.shadow-none) {
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.02);
            transition: box-shadow 0.3s ease;
        }

        #admin-root .dark main.dashboard-page [class*="rounded-"]:not(.flat-card):not(.shadow-none), 
        #admin-root .dark main.dashboard-page [class*="border-"]:not(.flat-card):not(.shadow-none) {
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 30px -5px rgba(0, 0, 0, 0.2);
        }

        /* Exclusions for Sidebar, Search, Specific Cards, and List Items */
        #admin-root aside,
        #admin-root header,
        #admin-root .sidebar-content,
        #admin-root nav a,
        #admin-root button[title*="Toggle"],
        #admin-root .appointment-card,
        #admin-root .gift-card,
        #admin-root .search-container,
        #admin-root tr,
        #admin-root li,
        #admin-root [class*="item-list"] > *,
        #admin-root [class*="list-row"] {
            box-shadow: none !important;
        }

        #admin-root main.dashboard-page button:hover:not(.flat-button),
        #admin-root main.dashboard-page a:hover:not(.flat-card) {
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }
    `}} />
);

// Error boundary: catches render-time crashes in lazy components (e.g. Dashboard)
// so the page shows the error instead of going silently blank. Also reports it.
class ErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { error: Error | null }
> {
    constructor(props: { children: React.ReactNode }) {
        super(props);
        this.state = { error: null };
    }
    static getDerivedStateFromError(error: Error) {
        return { error };
    }
    componentDidCatch(error: Error, info: React.ErrorInfo) {
        console.error('[ErrorBoundary]', error, info);
        try {
            navigator.sendBeacon(
                '/log_client.php',
                new Blob(
                    [
                        JSON.stringify({
                            kind: 'REACT_ERROR',
                            detail: (error && error.stack) || String(error),
                            componentStack: info && info.componentStack,
                            ua: navigator.userAgent,
                            t: Date.now(),
                        }),
                    ],
                    { type: 'application/json' }
                )
            );
        } catch (e) {}
    }
    render() {
        if (this.state.error) {
            return (
                <div
                    style={{
                        padding: '24px',
                        color: '#fff',
                        background: '#7f1d1d',
                        fontFamily: 'monospace',
                        whiteSpace: 'pre-wrap',
                        minHeight: '100vh',
                    }}
                >
                    <h2>⚠ Admin UI crashed during render</h2>
                    <p>{String(this.state.error && this.state.error.message)}</p>
                    <pre>{this.state.error && this.state.error.stack}</pre>
                </div>
            );
        }
        return this.props.children;
    }
}

function AdminApp() {
    return (
        <HelmetProvider>
            <QueryClientProvider client={queryClient}>
                <ApplySafariMode />
                <RealtimeAdminUpdater />
                <ChunkPreloader />
                {/* The back office runs its own warm ramp. Scoping it here keeps
                    the storefront's navy palette and gold text untouched. */}
                <div className="admin-theme">
                <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <ThemeProvider>
                        <AdminProvider>
                            <GlobalStyles />
                            <ToastProvider>
                            <ConfirmProvider>
                            <ErrorBoundary>
                            <Suspense fallback={<AdminLoadingSpinner />}>
                                <Routes>
                                    <Route path="/admin/login" element={<AdminLogin />} />
                                    
                                    <Route element={<PrivateRoute />}>
                                        <Route element={<AdminLayout />}>
                                            <Route path="/admin" element={<Dashboard />} />
                                            <Route path="/admin/appointments" element={<AppointmentManager />} />
                                            <Route path="/admin/alterings" element={<AlteringManager />} />
                                            <Route path="/admin/promocodes" element={<PromocodeManager />} />
                                            <Route path="/admin/products" element={<ProductManager />} />
                                            <Route path="/admin/collections" element={<CollectionManager />} />
                                            <Route path="/admin/pos-products" element={<PosProductManager />} />
                                            <Route path="/admin/drink-manager" element={<DrinkManager />} />
                                            <Route path="/admin/shoe-manager" element={<ShoeManager />} />
                                            <Route path="/admin/order-manager" element={<OrderManager />} />
                                            <Route path="/admin/sync-pos" element={<SyncPos />} />
                                            <Route path="/admin/products/bulk" element={<BulkProductEditor />} />
                                            <Route path="/admin/products/new" element={<ProductEditor isNew={true} />} />
                                            <Route path="/admin/products/:productId/edit" element={<ProductEditor />} />
                                            <Route path="/admin/customize-gift" element={<CustomizeGiftManager />} />
                                            <Route path="/admin/inventory" element={<InventoryManager />} />
                                            <Route path="/admin/seo" element={<SEOManager />} />
                                            <Route path="/admin/newsletter" element={<NewsletterManager />} />
                                            <Route path="/admin/audit-logs" element={<AuditLog />} />
                                            <Route path="/admin/users" element={<UserManager />} />
                                            <Route path="/admin/profile" element={<ProfileEditor />} />
                                            <Route path="/admin/customer-profiles" element={<CustomerProfileManager />} />
                                            <Route path="/admin/customer-profiles/:id" element={<CustomerProfileDetail />} />
                                            <Route path="/admin/sales-history" element={<SalesHistoryManager />} />
                                                                                        <Route path="/admin/daily-report" element={<DailyReportManager />} />
                                            {/* /admin/efferd-dashboard retired — new design is now /admin */}
                                            <Route path="/admin/ai" element={<AiAgentChat />} />
                                        </Route>
                                    </Route>
                                    
                                    {/* POS System - Full screen separate layout */}
                                    <Route element={<PrivateRoute />}>
                                        <Route element={<POSLayout />}>
                                            <Route path="/admin/pos" element={<POSInterface />} />
                                        </Route>
                                    </Route>
                                    
                                    {/* Fallback for admin routes */}
                                                                        <Route path="*" element={<div className="p-8 text-foreground bg-background">Admin Page Not Found</div>} />
                                </Routes>
                            </Suspense>
                            </ErrorBoundary>
                            </ConfirmProvider>
                            </ToastProvider>
                        </AdminProvider>
                    </ThemeProvider>
                </Router>
                </div>
            </QueryClientProvider>
        </HelmetProvider>
    );
}

export default AdminApp;