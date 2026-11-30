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
            `group relative flex items-center gap-3 rounded-[8px] px-2.5 py-2 text-[13px] transition-colors duration-150 ${isActive
                ? 'bg-white/[0.07] font-medium text-foreground'
                : 'text-muted-foreground hover:bg-white/[0.04] hover:text-foreground'
            }`
        }
    >
        {({ isActive }) => (
            <>
                <span
                    aria-hidden="true"
                    className={`absolute bottom-1.5 left-0 top-1.5 w-[2px] rounded-full bg-attire-accent transition-opacity duration-150 ${isActive ? 'opacity-100' : 'opacity-0'}`}
                />
                <item.icon size={16} strokeWidth={1.5} className="flex-shrink-0 opacity-80" />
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
            <div className="flex h-14 flex-shrink-0 items-center gap-2.5 border-b border-border px-4">
                <div className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-[6px] border border-border text-[11px] font-medium text-foreground">
                    AL
                </div>
                <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">
                        {OUTLET_CONFIG[activeOutlet]?.label || 'Attire Lounge'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">Operations</p>
                </div>
                {onClose && (
                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="ml-auto rounded-[6px] p-1.5 text-muted-foreground transition-colors duration-150 hover:bg-white/[0.06] hover:text-foreground"
                    >
                        <X size={16} strokeWidth={1.5} />
                    </button>
                )}
            </div>

            <nav className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Admin sections">
                {visibleGroups.map((group) => (
                    <div key={group.label}>
                        <h2 className="mb-2 px-2.5 text-[11px] font-medium text-muted-foreground">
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

            <div className="flex-shrink-0 border-t border-border p-3">
                <div className="grid grid-cols-2 gap-1.5">
                    <button
                        onClick={() => toggleDarkMode()}
                        aria-label={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                        className="flex items-center justify-center rounded-[8px] bg-white/[0.04] p-2.5 text-muted-foreground transition-colors duration-150 hover:bg-white/[0.07] hover:text-foreground"
                    >
                        {isDarkMode ? <Sun size={14} strokeWidth={1.5} /> : <Moon size={14} strokeWidth={1.5} />}
                    </button>
                    <button
                        onClick={() => setPerformanceMode(!performanceMode)}
                        aria-label="Toggle performance mode"
                        aria-pressed={performanceMode}
                        className={`flex items-center justify-center rounded-[8px] p-2.5 transition-colors duration-150 ${performanceMode ? 'bg-primary text-primary-foreground' : 'bg-white/[0.04] text-muted-foreground hover:bg-white/[0.07] hover:text-foreground'}`}
                    >
                        <Zap size={14} strokeWidth={1.5} />
                    </button>
                </div>
                <button
                    onClick={handleLogout}
                    className="mt-1.5 flex w-full items-center gap-3 rounded-[8px] px-2.5 py-2.5 text-[13px] text-muted-foreground transition-colors duration-150 hover:bg-white/[0.04] hover:text-foreground"
                >
                    <LogOut size={14} strokeWidth={1.5} />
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
                className="flex items-center gap-2 rounded-[8px] border border-border bg-secondary px-2.5 py-2 text-foreground transition-colors duration-150 hover:bg-white/[0.07]"
            >
                <span className="hidden text-[12px] font-medium sm:block">
                    {current?.label}
                </span>
                <span className="text-[12px] font-medium sm:hidden">
                    {current?.shortLabel}
                </span>
                <ChevronDown size={12} strokeWidth={1.5} className={`text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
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
                            className="absolute right-0 top-full z-[100] mt-2 w-56 overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-2xl"
                        >
                            <p className="mb-1 px-3 py-2 text-[11px] text-muted-foreground">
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
                                    className={`flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition-colors duration-150 ${activeOutlet === key
                                        ? 'bg-secondary text-foreground'
                                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                                    }`}
                                >
                                    <span
                                        className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                                        style={{ backgroundColor: config.color }}
                                    />
                                    <span className="text-[13px]">
                                        {config.label}
                                    </span>
                                    {activeOutlet === key && (
                                        <Check size={12} strokeWidth={1.5} className="ml-auto text-muted-foreground" />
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
            className={`relative flex h-dvh bg-background font-sans text-foreground selection:bg-primary selection:text-primary-foreground transition-colors duration-300 ${performanceMode ? 'performance-mode' : ''}`}
        >
            <ModernModal
                isOpen={showPOSWarning}
                onClose={() => setShowPOSWarning(false)}
                title="Discard Unsaved Changes?"
                maxWidth="max-w-md"
            >
                <div className="p-6">
                    <div className="mb-4 flex items-start gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                            <AlertCircle size={18} strokeWidth={1.5} />
                        </div>
                        <div>
                            <p className="mb-1 text-[14px] font-medium text-foreground">Unsaved changes</p>
                            <p className="text-[13px] leading-relaxed text-muted-foreground">
                                You are editing a record. Opening the POS system will discard what you have not saved.
                            </p>
                        </div>
                    </div>

                    <div className="mt-8 flex items-center gap-3">
                        <button
                            onClick={() => setShowPOSWarning(false)}
                            className="h-10 flex-1 rounded-[8px] border border-border bg-secondary px-4 text-[13px] font-medium text-foreground transition-colors duration-150 hover:bg-white/[0.07]"
                        >
                            Stay here
                        </button>
                        <button
                            onClick={() => {
                                setShowPOSWarning(false);
                                setIsEditing(false);
                                navigate('/admin/pos');
                            }}
                            className="h-10 flex-1 rounded-[8px] bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
                        >
                            Discard and open POS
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
                    className={`hidden flex-shrink-0 overflow-hidden bg-[#12110f] lg:block ${isRailCollapsed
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
                            className="fixed inset-y-0 left-0 z-[100] flex w-[252px] flex-col overflow-hidden bg-[#12110f] shadow-2xl"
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
                    <header className="z-20 flex h-16 flex-shrink-0 items-center justify-between gap-3 border-b border-border bg-card pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] max-sm:pl-[max(0.75rem,env(safe-area-inset-left))] max-sm:pr-[max(0.75rem,env(safe-area-inset-right))]">
                        <div className="flex min-w-0 items-center gap-3">
                            <button
                                onClick={() => setRailCollapsed((collapsed) => !collapsed)}
                                aria-label={isRailCollapsed ? 'Show sidebar' : 'Hide sidebar'}
                                aria-expanded={!isRailCollapsed}
                                title={isRailCollapsed ? 'Show sidebar' : 'Hide sidebar'}
                                className="hidden rounded-[8px] p-2 text-muted-foreground transition-colors duration-150 hover:bg-white/[0.06] hover:text-foreground active:scale-[0.98] lg:block"
                            >
                                {isRailCollapsed ? <PanelLeftOpen size={18} strokeWidth={1.5} /> : <PanelLeftClose size={18} strokeWidth={1.5} />}
                            </button>

                            <button
                                onClick={() => setSidebarOpen(true)}
                                aria-label="Open menu"
                                className="rounded-[8px] p-2 text-muted-foreground transition-colors duration-150 hover:bg-white/[0.06] hover:text-foreground active:scale-[0.98] lg:hidden"
                            >
                                <Menu size={20} strokeWidth={1.5} />
                            </button>

                            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 md:flex">
                                <span className="text-[12px] text-muted-foreground">
                                    {OUTLET_CONFIG[activeOutlet]?.label || 'Admin'}
                                </span>
                                <ChevronRight size={12} strokeWidth={1.5} className="flex-shrink-0 text-muted-foreground/60" />
                                <span className="truncate text-[12px] font-medium text-foreground">
                                    {currentItem?.name || 'Dashboard'}
                                </span>
                            </nav>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <button
                                onClick={handlePOSSwitch}
                                title="Open the POS system"
                                className="group flex items-center gap-2 rounded-[8px] border border-border bg-secondary px-2.5 py-2 transition-colors duration-150 hover:bg-white/[0.07] sm:px-3"
                            >
                                <ArrowLeftRight size={14} strokeWidth={1.5} className="text-muted-foreground group-hover:text-foreground" />
                                <span className="hidden text-[12px] font-medium text-foreground sm:block">
                                    Open POS
                                </span>
                            </button>

                            <div className="hidden h-4 w-px bg-border sm:block" />

                            <OutletSwitcher />

                            <AiAgentFab variant="header" />

                            <div className="hidden h-4 w-px bg-border md:block" />

                            <p className="hidden text-[12px] text-muted-foreground md:block">
                                {userRoles.includes('super-admin') ? 'Super admin' : 'Outlet admin'}
                            </p>
                            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-border bg-secondary sm:h-9 sm:w-9">
                                <UserCircle size={15} strokeWidth={1.5} className="text-muted-foreground" />
                            </div>
                        </div>

                        {performanceMode && (
                            <div className="absolute bottom-0 left-0 right-0 z-30 h-0.5 bg-primary" title="Performance mode active" />
                        )}
                    </header>
                )}

                <main className={`relative flex-1 ${isAiPage ? 'h-[calc(100dvh-4rem)] overflow-hidden bg-background p-0' : isPromocodePage ? 'overflow-y-auto bg-background p-0' : 'overflow-y-auto bg-background p-6'}`}>
                    <div className={`relative z-10 w-full ${isAiPage ? 'h-full' : ''}`}>
                        <React.Suspense fallback={
                            <div className="flex h-full min-h-[50vh] w-full flex-col items-center justify-center gap-4">
                                <LumaSpin size="lg" />
                                <p className="text-[12px] text-muted-foreground">Loading…</p>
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