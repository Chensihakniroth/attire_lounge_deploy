import React, { useState, useEffect } from 'react';
import {
    NavLink,
    useNavigate,
    useLocation,
    useOutlet,
} from 'react-router-dom';
import {
    LayoutDashboard,
    BarChart2,
    Receipt,
    Wallet,
    Ticket,
    Shirt,
    LayoutGrid,
    Package,
    Barcode,
    Footprints,
    Coffee,
    Users,
    Calendar,
    Scissors,
    Mail,
    Gift,
    RefreshCw,
    Search,
    User,
    History,
    UserCircle,
    LogOut,
    Menu,
    X,
    Sun,
    Moon,
    AlertCircle,
    Check,
    ArrowLeftRight,
    Zap,
    ChevronDown,
    ChevronRight,
    PanelLeftClose,
    PanelLeftOpen,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useTheme } from './ThemeContext';
import { useAdmin } from './AdminContext';
import { motion, AnimatePresence } from 'framer-motion';
import AiAgentFab from './AiAgentFab.jsx';
import ModernModal from '../../common/ModernModal';

/**
 * Navigation is grouped by what the operator is trying to do rather than by
 * module name. Six groups of two to six items scan faster than one list of
 * twenty-one, and every item now carries a distinct icon.
 *
 * `outlets` limits an item to specific outlets, `restricted` limits it to
 * super-admin. Both filters behave exactly as they did on the flat list.
 */
const NAV_GROUPS = [
    {
        label: 'Today',
        items: [
            { name: 'Dashboard', to: '/admin', icon: LayoutDashboard },
            { name: 'Daily Report', to: '/admin/daily-report', icon: BarChart2 },
        ],
    },
    {
        label: 'Sell',
        items: [
            { name: 'Orders', to: '/admin/order-manager', icon: Receipt, outlets: ['nile'] },
            { name: 'Sales History', to: '/admin/sales-history', icon: Wallet },
            { name: 'Promocodes', to: '/admin/promocodes', icon: Ticket },
        ],
    },
    {
        label: 'Catalogue',
        items: [
            { name: 'Products', to: '/admin/products', icon: Shirt, outlets: ['attire_lounge'] },
            { name: 'POS Products', to: '/admin/pos-products', icon: Barcode, outlets: ['attire_lounge'] },
            { name: 'Collections', to: '/admin/collections', icon: LayoutGrid, outlets: ['attire_lounge'] },
            { name: 'Inventory', to: '/admin/inventory', icon: Package, outlets: ['attire_lounge'] },
            { name: 'Shoe Manager', to: '/admin/shoe-manager', icon: Footprints, outlets: ['nile'] },
            { name: 'Drink Manager', to: '/admin/drink-manager', icon: Coffee, outlets: ['caffeine', 'kravat'] },
        ],
    },
    {
        label: 'Clients',
        items: [
            { name: 'Client Profiles', to: '/admin/customer-profiles', icon: Users, outlets: ['attire_lounge'] },
            { name: 'Appointments', to: '/admin/appointments', icon: Calendar },
            { name: 'Alterations', to: '/admin/alterings', icon: Scissors, outlets: ['attire_lounge'] },
            { name: 'Newsletter', to: '/admin/newsletter', icon: Mail, outlets: ['attire_lounge'] },
            { name: 'Gifts', to: '/admin/customize-gift', icon: Gift, outlets: ['attire_lounge'] },
        ],
    },
    {
        label: 'Storefront',
        items: [
            { name: 'Nile Sync', to: '/admin/sync-pos', icon: RefreshCw, outlets: ['nile'] },
            { name: 'SEO Manager', to: '/admin/seo', icon: Search },
        ],
    },
    {
        label: 'System',
        items: [
            { name: 'Users', to: '/admin/users', icon: User, restricted: true },
            { name: 'Audit Log', to: '/admin/audit-logs', icon: History, restricted: true },
            { name: 'Your Profile', to: '/admin/profile', icon: UserCircle },
        ],
    },
];

const NavItem = ({ item, onNavigate }) => (
    <NavLink
        to={item.to}
        end={item.to === '/admin'}
        onClick={onNavigate}
        className={({ isActive }) =>
            `group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] transition-colors duration-150 ${isActive
                ? 'bg-white/10 font-medium text-white'
                : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
            }`
        }
    >
        {({ isActive }) => (
            <>
                <span
                    aria-hidden="true"
                    className={`absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-full bg-attire-accent transition-opacity duration-150 ${isActive ? 'opacity-100' : 'opacity-0'}`}
                />
                <item.icon size={16} strokeWidth={1.7} className="flex-shrink-0 opacity-80" />
                <span className="truncate">{item.name}</span>
            </>
        )}
    </NavLink>
);

const SidebarBody = ({ onNavigate, onClose }) => {
    const { isDarkMode, toggleDarkMode } = useTheme();
    const { userRoles, performanceMode, setPerformanceMode, activeOutlet, OUTLET_CONFIG, logout } = useAdmin();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/admin/login');
    };

    const isSuperAdmin = userRoles.includes('super-admin');

    const visibleGroups = NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => {
            if (item.restricted && !isSuperAdmin) return false;
            if (item.outlets && !item.outlets.includes(activeOutlet)) return false;
            return true;
        }),
    })).filter((group) => group.items.length > 0);

    return (
        <>
            <div className="flex h-[62px] flex-shrink-0 items-center gap-2.5 border-b border-white/[0.08] px-4">
                <div className="grid h-7 w-7 flex-shrink-0 place-items-center border border-white/35 text-[10px] font-semibold tracking-wide text-white">
                    AL
                </div>
                <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium uppercase tracking-[0.22em] text-white">
                        {OUTLET_CONFIG[activeOutlet]?.label || 'Attire Lounge'}
                    </p>
                    <p className="mt-0.5 text-[9px] uppercase tracking-[0.16em] text-white/40">Operations</p>
                </div>
                {onClose && (
                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="ml-auto rounded-md p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>

            <nav className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-3 py-4" aria-label="Admin sections">
                {visibleGroups.map((group) => (
                    <div key={group.label}>
                        <h2 className="mb-1.5 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.19em] text-white/45">
                            {group.label}
                        </h2>
                        <div className="space-y-0.5">
                            {group.items.map((item) => (
                                <NavItem key={item.name} item={item} onNavigate={onNavigate} />
                            ))}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="flex-shrink-0 border-t border-white/[0.08] p-3">
                <div className="grid grid-cols-2 gap-1.5">
                    <button
                        onClick={() => toggleDarkMode()}
                        aria-label={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                        className="flex items-center justify-center rounded-md bg-white/[0.06] p-2.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        {isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
                    </button>
                    <button
                        onClick={() => setPerformanceMode(!performanceMode)}
                        aria-label="Toggle performance mode"
                        aria-pressed={performanceMode}
                        className={`flex items-center justify-center rounded-md p-2.5 transition-colors ${performanceMode ? 'bg-white text-attire-navy' : 'bg-white/[0.06] text-white/60 hover:bg-white/10 hover:text-white'}`}
                    >
                        <Zap size={14} />
                    </button>
                </div>
                <button
                    onClick={handleLogout}
                    className="mt-1.5 flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-[12.5px] text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                    <LogOut size={14} />
                    <span>Sign out</span>
                </button>
            </div>
        </>
    );
};

const OutletSwitcher = () => {
    const { activeOutlet, setActiveOutlet, OUTLET_CONFIG } = useAdmin();
    const [isOpen, setIsOpen] = useState(false);
    const navigate = useNavigate();
    const current = OUTLET_CONFIG[activeOutlet];

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-2 text-white/85 transition-colors hover:border-white/25 hover:bg-white/10"
            >
                <span className="hidden text-[11px] font-medium uppercase tracking-[0.14em] sm:block">
                    {current?.label}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] sm:hidden">
                    {current?.shortLabel}
                </span>
                <ChevronDown size={12} className={`text-white/50 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <motion.div
                            className="fixed inset-0 z-[90]"
                            onClick={() => setIsOpen(false)}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
                        />
                        <motion.div
                            role="listbox"
                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.96 }}
                            transition={{ duration: 0.15, ease: 'easeOut' }}
                            className="absolute right-0 top-full z-[100] mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-[#0f2b36] p-1.5 shadow-2xl"
                        >
                            <p className="mb-1 px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.3em] text-white/30">
                                Switch outlet
                            </p>
                            {Object.entries(OUTLET_CONFIG).map(([key, config]) => (
                                <button
                                    key={key}
                                    role="option"
                                    aria-selected={activeOutlet === key}
                                    onClick={() => {
                                        setActiveOutlet(key);
                                        setIsOpen(false);
                                        navigate('/admin');
                                    }}
                                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${activeOutlet === key
                                        ? 'bg-white/[0.12] text-white'
                                        : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
                                    }`}
                                >
                                    <span
                                        className={`h-2 w-2 flex-shrink-0 rounded-full ${activeOutlet === key ? 'ring-2 ring-white/40' : ''}`}
                                        style={{ backgroundColor: config.color }}
                                    />
                                    <span className="text-[10px] font-bold uppercase tracking-[0.15em]">
                                        {config.label}
                                    </span>
                                    {activeOutlet === key && (
                                        <Check size={12} className="ml-auto text-white/60" />
                                    )}
                                </button>
                            ))}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

const RAIL_STORAGE_KEY = 'al-admin-rail-collapsed';

const AdminLayout = () => {
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const [isDesktop, setIsDesktop] = useState(typeof window !== 'undefined' && window.innerWidth >= 1024);
    // The desktop rail collapses on demand. The choice is remembered so the
    // operator does not have to re-collapse it on every page load.
    const [isRailCollapsed, setRailCollapsed] = useState(
        () => typeof window !== 'undefined' && window.localStorage.getItem(RAIL_STORAGE_KEY) === '1'
    );

    useEffect(() => {
        try {
            window.localStorage.setItem(RAIL_STORAGE_KEY, isRailCollapsed ? '1' : '0');
        } catch {
            // Storage can be blocked (private mode). The layout must still work.
        }
    }, [isRailCollapsed]);

    useEffect(() => {
        const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // The drawer only exists below lg, so drop it on every breakpoint change.
    useEffect(() => {
        setSidebarOpen(false);
    }, [isDesktop]);

    return (
        <AdminLayoutContent
            isSidebarOpen={isSidebarOpen}
            setSidebarOpen={setSidebarOpen}
            isDesktop={isDesktop}
            isRailCollapsed={isRailCollapsed}
            setRailCollapsed={setRailCollapsed}
        />
    );
};

const AdminLayoutContent = ({
    isSidebarOpen,
    setSidebarOpen,
    isDesktop,
    isRailCollapsed,
    setRailCollapsed,
}) => {
    const { isEditing, setIsEditing, performanceMode, activeOutlet, OUTLET_CONFIG, userRoles } = useAdmin();
    const navigate = useNavigate();
    const location = useLocation();
    const currentOutlet = useOutlet();
    const [showPOSWarning, setShowPOSWarning] = useState(false);

    // While editing, the form owns the screen: no chrome, no nav.
    useEffect(() => {
        if (isEditing) setSidebarOpen(false);
    }, [isEditing, setSidebarOpen]);

    // Close the mobile drawer on navigation.
    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname, setSidebarOpen]);

    const handlePOSSwitch = () => {
        if (isEditing) setShowPOSWarning(true);
        else navigate('/admin/pos');
    };

    const isAiPage = location.pathname === '/admin/ai';
    const isPromocodePage = location.pathname === '/admin/promocodes';

    // Breadcrumb: longest nav path that prefixes the current route.
    const currentItem = NAV_GROUPS.flatMap((g) => g.items)
        .filter((i) => (i.to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(i.to)))
        .sort((a, b) => b.to.length - a.to.length)[0];

    return (
        <div
            id="admin-root"
            className={`flex h-dvh bg-[#fdfdfc] dark:bg-[#0d1117] font-sans text-gray-900 dark:text-[#c9d1d9] selection:bg-[#0d3542] selection:text-white transition-colors duration-300 relative ${performanceMode ? 'performance-mode' : ''}`}
        >
            <ModernModal
                isOpen={showPOSWarning}
                onClose={() => setShowPOSWarning(false)}
                title="Discard Unsaved Changes?"
                maxWidth="max-w-md"
            >
                <div className="p-6">
                    <div className="mb-4 flex items-center gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-500">
                            <AlertCircle size={24} />
                        </div>
                        <div>
                            <p className="mb-1 text-sm font-bold text-gray-900 dark:text-white">Unsaved Progress Detected</p>
                            <p className="text-xs leading-relaxed text-gray-500 dark:text-[#8b949e]">
                                You are currently editing a record. Switching to the POS system will discard your unsaved changes.
                            </p>
                        </div>
                    </div>

                    <div className="mt-8 flex items-center gap-3">
                        <button
                            onClick={() => setShowPOSWarning(false)}
                            className="flex-1 rounded-xl bg-gray-100 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-gray-600 transition-all hover:bg-gray-200 dark:bg-white/5 dark:text-[#8b949e] dark:hover:bg-white/10"
                        >
                            Stay in Admin
                        </button>
                        <button
                            onClick={() => {
                                setShowPOSWarning(false);
                                setIsEditing(false);
                                navigate('/admin/pos');
                            }}
                            className="flex-1 rounded-xl bg-orange-500 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-orange-500/20 transition-all hover:bg-orange-600"
                        >
                            Yes, Discard
                        </button>
                    </div>
                </div>
            </ModernModal>

            {/* Persistent rail from lg up. Collapses on demand. */}
            {!isEditing && (
                <motion.aside
                    initial={false}
                    animate={{ width: isRailCollapsed ? 0 : 252 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className={`hidden flex-shrink-0 overflow-hidden bg-[#0a222c] lg:block ${isRailCollapsed
                        ? 'invisible pointer-events-none border-r-0 transition-[visibility] delay-200'
                        : 'visible border-r border-white/[0.06] transition-[visibility] delay-0'
                        }`}
                >
                    <div className="flex h-full w-[252px] flex-col">
                        <SidebarBody />
                    </div>
                </motion.aside>
            )}

            {/* Drawer below lg */}
            <AnimatePresence>
                {!isEditing && !isDesktop && isSidebarOpen && (
                    <>
                        <motion.div
                            className="fixed inset-0 z-[90] bg-black/60"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSidebarOpen(false)}
                        />
                        <motion.aside
                            className="fixed inset-y-0 left-0 z-[100] flex w-[252px] flex-col overflow-hidden bg-[#0a222c] shadow-2xl"
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <SidebarBody onNavigate={() => setSidebarOpen(false)} onClose={() => setSidebarOpen(false)} />
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                {!isEditing && (
                    <header className="z-20 flex h-16 flex-shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-attire-navy pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] max-sm:pl-[max(0.75rem,env(safe-area-inset-left))] max-sm:pr-[max(0.75rem,env(safe-area-inset-right))]">
                        <div className="flex min-w-0 items-center gap-3">
                            <button
                                onClick={() => setRailCollapsed((collapsed) => !collapsed)}
                                aria-label={isRailCollapsed ? 'Show sidebar' : 'Hide sidebar'}
                                aria-expanded={!isRailCollapsed}
                                title={isRailCollapsed ? 'Show sidebar' : 'Hide sidebar'}
                                className="hidden rounded-lg p-2 text-white/60 transition-all hover:bg-white/10 hover:text-white active:scale-95 lg:block"
                            >
                                {isRailCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
                            </button>

                            <button
                                onClick={() => setSidebarOpen(true)}
                                aria-label="Open menu"
                                className="rounded-lg p-2 text-white/60 transition-all hover:bg-white/10 hover:text-white active:scale-95 lg:hidden"
                            >
                                <Menu size={20} />
                            </button>

                            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 md:flex">
                                <span className="text-[11px] uppercase tracking-[0.14em] text-white/45">
                                    {OUTLET_CONFIG[activeOutlet]?.label || 'Admin'}
                                </span>
                                <ChevronRight size={12} className="flex-shrink-0 text-white/25" />
                                <span className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-white">
                                    {currentItem?.name || 'Dashboard'}
                                </span>
                            </nav>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <button
                                onClick={handlePOSSwitch}
                                title="Open POS system"
                                className="group flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-2.5 py-2 transition-all hover:bg-white sm:px-3"
                            >
                                <ArrowLeftRight size={14} className="text-white group-hover:text-attire-navy" />
                                <span className="hidden text-[11px] font-bold uppercase tracking-widest text-white group-hover:text-attire-navy sm:block">
                                    Open POS
                                </span>
                            </button>

                            <div className="hidden h-4 w-px bg-white/20 sm:block" />

                            <OutletSwitcher />

                            <AiAgentFab variant="header" />

                            <div className="hidden h-4 w-px bg-white/20 md:block" />

                            <div className="hidden text-right md:block">
                                <p className="mb-0.5 text-[11px] font-bold uppercase leading-none tracking-wider text-white">
                                    Administrator
                                </p>
                                <p className="text-[10px] uppercase tracking-[0.18em] text-white/55">
                                    {userRoles.includes('super-admin') ? 'Master Access' : 'Outlet Access'}
                                </p>
                            </div>
                            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 sm:h-9 sm:w-9">
                                <UserCircle size={15} className="text-white" />
                            </div>
                        </div>

                        {performanceMode && (
                            <div className="absolute bottom-0 left-0 right-0 z-30 h-0.5 bg-white" title="Sovereign Sync Active" />
                        )}
                    </header>
                )}

                <main className={`relative flex-1 ${isAiPage ? 'h-[calc(100dvh-4rem)] overflow-hidden bg-background p-0 dark:bg-[#0d1117]' : isPromocodePage ? 'overflow-y-auto bg-[#0b0c10] p-0' : 'overflow-y-auto bg-background p-6 dark:bg-[#0d1117]'}`}>
                    <div className={`relative z-10 w-full ${isAiPage ? 'h-full' : ''}`}>
                        <React.Suspense fallback={
                            <div className="flex h-full min-h-[50vh] w-full flex-col items-center justify-center gap-4">
                                <LumaSpin size="lg" />
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400">Loading Module...</p>
                            </div>
                        }>
                            {currentOutlet}
                        </React.Suspense>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default AdminLayout;