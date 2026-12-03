// resources/js/components/MainApp.tsx
import React, { Suspense, lazy, useEffect, ReactNode } from 'react';
import {
    BrowserRouter as Router,
    Routes,
    Route,
    useLocation,
} from 'react-router-dom';
import { AnimatePresence, LazyMotion, domAnimation } from 'framer-motion';
import Lenis from 'lenis';
import usePullToRefresh from '../hooks/usePullToRefresh';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';

// Initialize QueryClient
const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false,
            retry: 1,
            staleTime: 30 * 60 * 1000, // Data is fresh for 30 minutes
            gcTime: 60 * 60 * 1000, // Keep unused data for 1 hour
        },
    },
});

// Components
import LoadingSpinner from './common/LoadingSpinner.jsx';
import Footer from './layouts/Footer.jsx';
import Navigation from './layouts/Navigation.jsx';
import PageTransition from './common/PageTransition.jsx';

// Declare global for Lenis
declare global {
    interface Window {
        lenis: Lenis | null;
        Echo: any;
    }
}

const RealtimeUpdater: React.FC = () => {
    useEffect(() => {
        if (typeof window !== 'undefined' && window.Echo) {
            const channel = window.Echo.channel('admin-notifications');

            const handleUpdate = () => {
                console.log(
                    'MainApp: Real-time update received! Invalidating queries...'
                );
                queryClient.invalidateQueries();
            };

            channel.listen('.collection.updated', handleUpdate);
            channel.listen('.product.updated', handleUpdate);
            channel.listen('.stock.updated', handleUpdate);

            return () => {
                window.Echo.leaveChannel('admin-notifications');
            };
        }
    }, []);

    return null;
};

// Pages that you have created
const lazyWithRetry = (componentImport: () => Promise<any>) =>
    lazy(async () => {
        const pageHasAlreadyBeenForceRefreshed = JSON.parse(
            window.localStorage.getItem('page-has-been-force-refreshed') ||
                'false'
        );
        try {
            const component = await componentImport();
            window.localStorage.setItem(
                'page-has-been-force-refreshed',
                'false'
            );
            return component;
        } catch (error) {
            if (!pageHasAlreadyBeenForceRefreshed) {
                window.localStorage.setItem(
                    'page-has-been-force-refreshed',
                    'true'
                );
                return window.location.reload();
            }
            throw error;
        }
    });

const HomePage = lazyWithRetry(() => import('./pages/HomePage.tsx'));
const CollectionsPage = lazyWithRetry(
    () => import('./pages/CollectionsPage.jsx')
);
const ProductListPage = lazyWithRetry(
    () => import('./pages/ProductListPage.tsx')
);
const ProductDetailPage = lazyWithRetry(
    () => import('./pages/ProductDetailPage.tsx')
);
const LookbookPage = lazyWithRetry(() => import('./pages/LookbookPage'));
const FashionShowPage = lazyWithRetry(
    () => import('./pages/FashionShowPage.jsx')
);
const ContactPage = lazyWithRetry(() => import('./pages/ContactPage'));
const CustomizeGiftPage = lazyWithRetry(
    () => import('./pages/CustomizeGiftPage.jsx')
);
const FavoritesPage = lazyWithRetry(() => import('./pages/FavoritesPage.jsx'));
import { isSafari } from '../helpers/browserUtils.js';

const PrivacyPolicyPage = lazyWithRetry(
    () => import('./pages/PrivacyPolicyPage.jsx')
);
const TermsOfServicePage = lazyWithRetry(
    () => import('./pages/TermsOfServicePage.jsx')
);
const ReturnPolicyPage = lazyWithRetry(
    () => import('./pages/ReturnPolicyPage.jsx')
);

// Simple placeholder for non-existent pages
const Placeholder: React.FC<{ title: string }> = ({ title }) => (
    <div className="min-h-screen px-6 pt-24">
        <div className="mx-auto max-w-4xl">
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-[hsl(var(--attire-bronze-ink))]">
                Attire Lounge
            </p>
            <h1 className="mt-3 font-serif text-[28px] leading-tight text-[#0d3542]">
                {title}
            </h1>
            <p className="mt-2 text-[15px] font-light text-[#35505a]">
                This page is still being made.
            </p>
        </div>
    </div>
);

interface LayoutProps {
    children: ReactNode;
    includeHeader?: boolean;
    includeFooter?: boolean;
    includePadding?: boolean;
}

// Layout wrapper component - ALWAYS includes Footer (except for HomePage)
const Layout: React.FC<LayoutProps> = ({
    children,
    includeHeader = true,
    includeFooter = true,
    includePadding = true,
}) => {
    return (
        <PageTransition>
            <div className="min-h-[100dvh] flex flex-col bg-[#faf8f3]">
                {includeHeader && <Navigation />}
                {/* pt-16 matches the navbar's h-16 exactly, both rem-based, so no
                    strip of the layout's black can show between them on mobile. */}
                <main
                    className={`flex-grow ${includePadding ? 'pt-16 md:pt-0' : ''}`}
                >
                    {children}
                </main>
                {includeFooter && <Footer />}
            </div>
        </PageTransition>
    );
};

const LenisScroll: React.FC = () => {
    useEffect(() => {
        // Global Safari detection for CSS targeting
        if (typeof document !== 'undefined') {
            document.body.setAttribute('data-safari', isSafari().toString());
        }

        // Initialize Lenis if it doesn't exist
        if (!window.lenis) {
            const isSafariBrowser = isSafari();

            // Detect mobile/touch devices — disable smooth scroll on mobile
            // Mobile browsers have optimized native scroll that Lenis can't improve
            const isMobile =
                /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
                    navigator.userAgent
                ) ||
                (window.matchMedia &&
                    window.matchMedia('(pointer: coarse)').matches);

            const lenis = new Lenis({
                lerp: isMobile ? 1 : 0.1, // No smoothing on mobile (instant)
                orientation: 'vertical',
                gestureOrientation: 'vertical',
                smoothWheel: !isMobile, // Disable smooth wheel on mobile
                wheelMultiplier: isSafariBrowser ? 0.8 : 1.0,
                touchMultiplier: isMobile ? 0 : 1.5, // Disable touch smoothing on mobile
                syncTouch: false, // NEVER sync touch — causes jank on mobile
                infinite: false,
            });

            window.lenis = lenis;

            // Optimized RAF loop — only run when tab is visible
            let rafId: number;
            let isRunning = true;

            function raf(time: number) {
                if (!isRunning) return;
                lenis.raf(time);
                rafId = requestAnimationFrame(raf);
            }

            rafId = requestAnimationFrame(raf);

            // Pause RAF when tab is hidden (saves battery + prevents jank)
            const handleVisibility = () => {
                if (document.hidden) {
                    isRunning = false;
                } else {
                    isRunning = true;
                    rafId = requestAnimationFrame(raf);
                }
            };
            document.addEventListener('visibilitychange', handleVisibility);

            return () => {
                isRunning = false;
                cancelAnimationFrame(rafId);
                document.removeEventListener(
                    'visibilitychange',
                    handleVisibility
                );
                lenis.destroy();
                window.lenis = null;
            };
        }
    }, []);

    return null;
};

const AnimatedRoutes: React.FC = () => {
    const location = useLocation();

    const handleExitComplete = () => {
        if (typeof window !== 'undefined') {
            window.scrollTo(0, 0);
            if (window.lenis) {
                window.lenis.scrollTo(0, { immediate: true });
            }
        }
    };

    return (
        <AnimatePresence mode="wait" onExitComplete={handleExitComplete}>
            <Routes location={location} key={location.pathname}>
                {/* HomePage route - Footer is integrated INSIDE HomePage as section 4 */}
                <Route
                    path="/"
                    element={
                        <PageTransition>
                            <div className="min-h-screen flex flex-col">
                                <main className="flex-grow">
                                    <HomePage />
                                </main>
                            </div>
                        </PageTransition>
                    }
                />

                {/* All other routes use Layout with Footer */}
                <Route
                    path="/collections"
                    element={
                        <Layout>
                            <CollectionsPage />
                        </Layout>
                    }
                />
                <Route
                    path="/products"
                    element={
                        <Layout>
                            <ProductListPage />
                        </Layout>
                    }
                />
                <Route
                    path="/products/:collectionSlug"
                    element={
                        <Layout>
                            <ProductListPage />
                        </Layout>
                    }
                />
                <Route
                    path="/product/:productId"
                    element={
                        <Layout
                            includeHeader={false}
                            includeFooter={false}
                            includePadding={false}
                        >
                            <ProductDetailPage />
                        </Layout>
                    }
                />
                <Route
                    path="/lookbook"
                    element={
                        <Layout>
                            <LookbookPage />
                        </Layout>
                    }
                />
                <Route
                    path="/fashion-show"
                    element={
                        <Layout includePadding={false}>
                            <FashionShowPage />
                        </Layout>
                    }
                />
                <Route
                    path="/contact"
                    element={
                        <Layout>
                            <ContactPage />
                        </Layout>
                    }
                />
                <Route
                    path="/customize-gift"
                    element={
                        <Layout>
                            <CustomizeGiftPage />
                        </Layout>
                    }
                />
                <Route
                    path="/favorites"
                    element={
                        <Layout>
                            <FavoritesPage />
                        </Layout>
                    }
                />

                {/* Simple placeholders - all with Footer */}
                <Route
                    path="/styling"
                    element={
                        <Layout>
                            <Placeholder title="Styling" />
                        </Layout>
                    }
                />
                <Route
                    path="/journal"
                    element={
                        <Layout>
                            <Placeholder title="Journal" />
                        </Layout>
                    }
                />
                <Route
                    path="/about"
                    element={
                        <Layout>
                            <Placeholder title="About" />
                        </Layout>
                    }
                />
                <Route
                    path="/shipping"
                    element={
                        <Layout>
                            <Placeholder title="Shipping" />
                        </Layout>
                    }
                />
                <Route
                    path="/privacy"
                    element={
                        <Layout>
                            <PrivacyPolicyPage />
                        </Layout>
                    }
                />
                <Route
                    path="/terms"
                    element={
                        <Layout>
                            <TermsOfServicePage />
                        </Layout>
                    }
                />
                <Route
                    path="/returns"
                    element={
                        <Layout>
                            <ReturnPolicyPage />
                        </Layout>
                    }
                />
                <Route
                    path="/appointment"
                    element={
                        <Layout>
                            <Placeholder title="Appointment" />
                        </Layout>
                    }
                />
                <Route
                    path="/membership"
                    element={
                        <Layout>
                            <Placeholder title="Membership" />
                        </Layout>
                    }
                />
                <Route
                    path="/faq"
                    element={
                        <Layout>
                            <Placeholder title="FAQ" />
                        </Layout>
                    }
                />

                {/* 404 */}
                <Route
                    path="*"
                    element={
                        <Layout>
                            <Placeholder title="Page Not Found" />
                        </Layout>
                    }
                />
            </Routes>
        </AnimatePresence>
    );
};

const GlobalStyles = () => (
    <style
        dangerouslySetInnerHTML={{
            __html: `
        *::-webkit-scrollbar { display: none !important; }
        * { -ms-overflow-style: none !important; scrollbar-width: none !important; }
    `,
        }}
    />
);

function MainApp() {
    // Invalidate React Query cache on pull-to-refresh instead of hard reload
    usePullToRefresh(() => {
        queryClient.invalidateQueries();
        window.scrollTo(0, 0);
    });

    return (
        <HelmetProvider>
            <QueryClientProvider client={queryClient}>
                <RealtimeUpdater />
                <LazyMotion features={domAnimation}>
                    <Router
                        future={{
                            v7_startTransition: true,
                            v7_relativeSplatPath: true,
                        }}
                    >
                        <GlobalStyles />
                        <LenisScroll />
                        {/* ScrollToTop removed as it conflicts with exit animations, handled in onExitComplete */}
                        <Suspense fallback={<LoadingSpinner />}>
                            <AnimatedRoutes />
                        </Suspense>
                    </Router>
                </LazyMotion>
            </QueryClientProvider>
        </HelmetProvider>
    );
}

export default MainApp;
