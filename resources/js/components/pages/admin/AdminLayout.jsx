import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, useOutlet } from 'react-router-dom';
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
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { EASE_OUT, DUR, GLIDE, pageIn, itemIn } from '@/lib/motion';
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
            {
                name: 'Daily Report',
                to: '/admin/daily-report',
                icon: BarChart2,
            },
        ],
    },
    {
        label: 'Sell',
        items: [
            {
                name: 'Orders',
                to: '/admin/order-manager',
                icon: Receipt,
                outlets: ['nile'],
            },
            { name: 'Sales History', to: '/admin/sales-history', icon: Wallet },
            { name: 'Promocodes', to: '/admin/promocodes', icon: Ticket },
        ],
    },
    {
        label: 'Catalogue',
        items: [
            {
                name: 'Products',
                to: '/admin/products',
                icon: Shirt,
                outlets: ['attire_lounge'],
            },
            {
                name: 'POS Products',
                to: '/admin/pos-products',
                icon: Barcode,
                outlets: ['attire_lounge'],
            },
            {
                name: 'Collections',
                to: '/admin/collections',
                icon: LayoutGrid,
                outlets: ['attire_lounge'],
            },
            {
                name: 'Inventory',
                to: '/admin/inventory',
                icon: Package,
                outlets: ['attire_lounge'],
            },
            {
                name: 'Shoe Manager',
                to: '/admin/shoe-manager',
                icon: Footprints,
                outlets: ['nile'],
            },
            {
                name: 'Drink Manager',
                to: '/admin/drink-manager',
                icon: Coffee,
                outlets: ['caffeine', 'kravat'],
            },
        ],
    },
    {
        label: 'Clients',
        items: [
            {
                name: 'Client Profiles',
                to: '/admin/customer-profiles',
                icon: Users,
                outlets: ['attire_lounge'],
            },
            { name: 'Appointments', to: '/admin/appointments', icon: Calendar },
            {
                name: 'Alterations',
                to: '/admin/alterings',
                icon: Scissors,
                outlets: ['attire_lounge'],
            },
            {
                name: 'Newsletter',
                to: '/admin/newsletter',
                icon: Mail,
                outlets: ['attire_lounge'],
            },
            {
                name: 'Gifts',
                to: '/admin/customize-gift',
                icon: Gift,
                outlets: ['attire_lounge'],
            },
        ],
    },
    {
        label: 'Storefront',
        items: [
            {
                name: 'Nile Sync',
                to: '/admin/sync-pos',
                icon: RefreshCw,
                outlets: ['nile'],
            },
            { name: 'SEO Manager', to: '/admin/seo', icon: Search },
        ],
    },
    {
        label: 'System',
        items: [
            { name: 'Users', to: '/admin/users', icon: User, restricted: true },
            {
                name: 'Audit Log',
                to: '/admin/audit-logs',
                icon: History,
                restricted: true,
            },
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
            `group press relative flex items-center gap-3 px-2.5 py-2 text-[12.5px] transition-colors duration-150 ${
                isActive
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`
        }
    >
        {({ isActive }) => (
            <>
                {/* One element, shared between items: when the route changes the
                    highlight travels to the new row instead of blinking off one
                    and on the other. */}
                {isActive && (
                    <motion.span
                        aria-hidden="true"
                        layoutId="admin-nav-active"
                        transition={GLIDE}
                        className="absolute inset-0 bg-secondary"
                    >
                        <span className="absolute bottom-1.5 left-0 top-1.5 w-[2px] bg-primary" />
                    </motion.span>
                )}
                <item.icon
                    size={16}
                    strokeWidth={1.5}
                    className="relative flex-shrink-0 opacity-80"
                />
                <span className="relative truncate">{item.name}</span>
            </>
        )}
    </NavLink>
);

const SidebarBody = ({ onNavigate, onClose }) => {
    const { isDarkMode, toggleDarkMode } = useTheme();
    const {
        userRoles,
        performanceMode,
        setPerformanceMode,
        activeOutlet,
        OUTLET_CONFIG,
        logout,
    } = useAdmin();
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
            if (item.outlets && !item.outlets.includes(activeOutlet))
                return false;
            return true;
        }),
    })).filter((group) => group.items.length > 0);

    return (
        <>
            {/* The rail header wears the same navy band as the main header, so
                the two sides of the frame read as one piece of the brand. */}
            <div className="brand-bar flex h-16 flex-shrink-0 items-center gap-2.5 px-4">
                <div className="bar-plate grid h-7 w-7 flex-shrink-0 place-items-center text-[10px] font-medium tracking-[0.08em] text-[#0d3542]">
                    AL
                </div>
                <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">
                        {OUTLET_CONFIG[activeOutlet]?.label || 'Attire Lounge'}
                    </p>
                    <p className="bar-soft mt-0.5 text-[11px]">
                        Operations
                    </p>
                </div>
                {onClose && (
                    <button
                        onClick={onClose}
                        aria-label="Close menu"
                        className="press bar-ghost ml-auto p-1.5"
                    >
                        <X size={16} strokeWidth={1.5} />
                    </button>
                )}
            </div>

            <nav
                className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4"
                aria-label="Admin sections"
            >
                {visibleGroups.map((group, groupIndex) => (
                    <motion.div
                        key={group.label}
                        initial={itemIn(groupIndex).initial}
                        animate={itemIn(groupIndex).animate}
                        transition={itemIn(groupIndex).transition}
                    >
                        <h2 className="mb-2 px-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                            {group.label}
                        </h2>
                        <div className="space-y-0.5">
                            {group.items.map((item) => (
                                <NavItem
                                    key={item.name}
                                    item={item}
                                    onNavigate={onNavigate}
                                />
                            ))}
                        </div>
                    </motion.div>
                ))}
            </nav>

            <div className="flex-shrink-0 border-t border-border p-3">
                <div className="grid grid-cols-2 gap-1.5">
                    <button
                        onClick={() => toggleDarkMode()}
                        aria-label={
                            isDarkMode
                                ? 'Switch to light theme'
                                : 'Switch to dark theme'
                        }
                        className="press flex items-center justify-center border border-border p-2.5 text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                    >
                        {isDarkMode ? (
                            <Sun size={14} strokeWidth={1.5} />
                        ) : (
                            <Moon size={14} strokeWidth={1.5} />
                        )}
                    </button>
                    <button
                        onClick={() => setPerformanceMode(!performanceMode)}
                        aria-label="Toggle performance mode"
                        aria-pressed={performanceMode}
                        className={`press flex items-center justify-center border p-2.5 transition-colors duration-150 ${performanceMode ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground'}`}
                    >
                        <Zap size={14} strokeWidth={1.5} />
                    </button>
                </div>
                <button
                    onClick={handleLogout}
                    className="press mt-1.5 flex w-full items-center gap-3 px-2.5 py-2.5 text-[12.5px] text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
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
                className="press bar-ghost flex items-center gap-2 px-2.5 py-2"
            >
                <span className="hidden text-[12px] font-medium sm:block">
                    {current?.label}
                </span>
                <span className="text-[12px] font-medium sm:hidden">
                    {current?.shortLabel}
                </span>
                <ChevronDown
                    size={12}
                    strokeWidth={1.5}
                    className={`opacity-60 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                />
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
                            transition={{ duration: DUR.fast }}
                            style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
                        />
                        <motion.div
                            role="listbox"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -3 }}
                            transition={{ duration: DUR.fast, ease: EASE_OUT }}
                            className="absolute right-0 top-full z-[100] mt-2 w-56 overflow-hidden border border-border bg-card p-1.5 text-foreground shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]"
                        >
                            <p className="mb-1 px-3 py-2 text-[11px] text-muted-foreground">
                                Switch outlet
                            </p>
                            {Object.entries(OUTLET_CONFIG).map(
                                ([key, config]) => (
                                    <button
                                        key={key}
                                        role="option"
                                        aria-selected={activeOutlet === key}
                                        onClick={() => {
                                            setActiveOutlet(key);
                                            setIsOpen(false);
                                            navigate('/admin');
                                        }}
                                        className={`press flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors duration-150 ${
                                            activeOutlet === key
                                                ? 'bg-secondary text-foreground'
                                                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                                        }`}
                                    >
                                        <span
                                            className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                                            style={{
                                                backgroundColor: config.color,
                                            }}
                                        />
                                        <span className="text-[13px]">
                                            {config.label}
                                        </span>
                                        {activeOutlet === key && (
                                            <Check
                                                size={12}
                                                strokeWidth={1.5}
                                                className="ml-auto text-muted-foreground"
                                            />
                                        )}
                                    </button>
                                )
                            )}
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
    const [isDesktop, setIsDesktop] = useState(
        typeof window !== 'undefined' && window.innerWidth >= 1024
    );
    // The desktop rail collapses on demand. The choice is remembered so the
    // operator does not have to re-collapse it on every page load.
    const [isRailCollapsed, setRailCollapsed] = useState(
        () =>
            typeof window !== 'undefined' &&
            window.localStorage.getItem(RAIL_STORAGE_KEY) === '1'
    );

    useEffect(() => {
        try {
            window.localStorage.setItem(
                RAIL_STORAGE_KEY,
                isRailCollapsed ? '1' : '0'
            );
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
    const {
        isEditing,
        setIsEditing,
        performanceMode,
        activeOutlet,
        OUTLET_CONFIG,
        userRoles,
    } = useAdmin();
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
        .filter((i) =>
            i.to === '/admin'
                ? location.pathname === '/admin'
                : location.pathname.startsWith(i.to)
        )
        .sort((a, b) => b.to.length - a.to.length)[0];

    return (
        <MotionConfig reducedMotion="user">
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
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-border text-muted-foreground">
                                <AlertCircle size={18} strokeWidth={1.5} />
                            </div>
                            <div>
                                <p className="mb-1 text-[14px] font-medium text-foreground">
                                    Unsaved changes
                                </p>
                                <p className="text-[13px] leading-relaxed text-muted-foreground">
                                    You are editing a record. Opening the POS
                                    system will discard what you have not saved.
                                </p>
                            </div>
                        </div>

                        <div className="mt-8 flex items-center gap-3">
                            <button
                                onClick={() => setShowPOSWarning(false)}
                                className="h-10 flex-1 border border-border px-4 text-[12.5px] font-medium text-foreground transition-colors duration-150 hover:bg-secondary"
                            >
                                Stay here
                            </button>
                            <button
                                onClick={() => {
                                    setShowPOSWarning(false);
                                    setIsEditing(false);
                                    navigate('/admin/pos');
                                }}
                                className="h-10 flex-1 bg-primary px-4 text-[12.5px] font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
                            >
                                Discard and open POS
                            </button>
                        </div>
                    </div>
                </ModernModal>

                {/* Persistent rail from lg up. Collapses on demand: the width is the
                state change, so it animates; the contents fade out slightly
                faster than the rail closes so nothing is clipped mid-slide. */}
                {!isEditing && (
                    <motion.aside
                        initial={false}
                        animate={{ width: isRailCollapsed ? 0 : 252 }}
                        transition={{ duration: DUR.slow, ease: EASE_OUT }}
                        className={`hidden flex-shrink-0 overflow-hidden bg-card lg:block ${
                            isRailCollapsed
                                ? 'invisible pointer-events-none border-r-0 transition-[visibility] delay-300'
                                : 'visible border-r border-border transition-[visibility] delay-0'
                        }`}
                    >
                        <motion.div
                            initial={false}
                            animate={{
                                opacity: isRailCollapsed ? 0 : 1,
                                x: isRailCollapsed ? -10 : 0,
                            }}
                            transition={{ duration: DUR.base, ease: EASE_OUT }}
                            className="flex h-full w-[252px] flex-col"
                        >
                            <SidebarBody />
                        </motion.div>
                    </motion.aside>
                )}

                {/* Drawer below lg */}
                <AnimatePresence>
                    {!isEditing && !isDesktop && isSidebarOpen && (
                        <>
                            <motion.div
                                className="fixed inset-0 z-[90] bg-[#0d3542]/35"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setSidebarOpen(false)}
                            />
                            <motion.aside
                                className="fixed inset-y-0 left-0 z-[100] flex w-[252px] flex-col overflow-hidden border-r border-border bg-card shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]"
                                initial={{ x: '-100%' }}
                                animate={{ x: 0 }}
                                exit={{ x: '-100%' }}
                                transition={{
                                    duration: 0.32,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                            >
                                <SidebarBody
                                    onNavigate={() => setSidebarOpen(false)}
                                    onClose={() => setSidebarOpen(false)}
                                />
                            </motion.aside>
                        </>
                    )}
                </AnimatePresence>

                <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                    {!isEditing && (
                        <header className="brand-bar relative z-20 flex h-16 flex-shrink-0 items-center justify-between gap-3 pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] max-sm:pl-[max(0.75rem,env(safe-area-inset-left))] max-sm:pr-[max(0.75rem,env(safe-area-inset-right))]">
                            <div className="flex min-w-0 items-center gap-3">
                                <button
                                    onClick={() =>
                                        setRailCollapsed(
                                            (collapsed) => !collapsed
                                        )
                                    }
                                    aria-label={
                                        isRailCollapsed
                                            ? 'Show sidebar'
                                            : 'Hide sidebar'
                                    }
                                    aria-expanded={!isRailCollapsed}
                                    title={
                                        isRailCollapsed
                                            ? 'Show sidebar'
                                            : 'Hide sidebar'
                                    }
                                    className="press hidden border-0 p-2 transition-colors duration-150 hover:bg-[rgba(250,248,243,0.1)] hover:text-[#faf8f3] lg:block"
                                >
                                    {isRailCollapsed ? (
                                        <PanelLeftOpen
                                            size={18}
                                            strokeWidth={1.5}
                                        />
                                    ) : (
                                        <PanelLeftClose
                                            size={18}
                                            strokeWidth={1.5}
                                        />
                                    )}
                                </button>

                                <button
                                    onClick={() => setSidebarOpen(true)}
                                    aria-label="Open menu"
                                    className="press p-2 transition-colors duration-150 hover:bg-[rgba(250,248,243,0.1)] hover:text-[#faf8f3] lg:hidden"
                                >
                                    <Menu size={20} strokeWidth={1.5} />
                                </button>

                                <nav
                                    aria-label="Breadcrumb"
                                    className="hidden min-w-0 items-center gap-2 md:flex"
                                >
                                    <span className="bar-soft text-[10px] font-medium uppercase tracking-[0.16em]">
                                        {OUTLET_CONFIG[activeOutlet]?.label ||
                                            'Admin'}
                                    </span>
                                    <ChevronRight
                                        size={12}
                                        strokeWidth={1.5}
                                        className="flex-shrink-0 opacity-40"
                                    />
                                    {/* The page name is the one piece of the bar that
                                    changes on navigation, so it is the one piece
                                    that animates. */}
                                    <AnimatePresence
                                        mode="wait"
                                        initial={false}
                                    >
                                        <motion.span
                                            key={
                                                currentItem?.name || 'Dashboard'
                                            }
                                            initial={{ opacity: 0, y: -3 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 3 }}
                                            transition={{
                                                duration: DUR.fast,
                                                ease: EASE_OUT,
                                            }}
                                            className="truncate text-[12.5px] text-[#faf8f3]"
                                        >
                                            {currentItem?.name || 'Dashboard'}
                                        </motion.span>
                                    </AnimatePresence>
                                </nav>
                            </div>

                            <div className="flex items-center gap-2 sm:gap-3">
                                <button
                                    onClick={handlePOSSwitch}
                                    title="Open the POS system"
                                    className="press bar-ghost group flex items-center gap-2 px-2.5 py-2 sm:px-3"
                                >
                                    <ArrowLeftRight
                                        size={14}
                                        strokeWidth={1.5}
                                    />
                                    <span className="hidden text-[12px] font-medium sm:block">
                                        Open POS
                                    </span>
                                </button>

                                <div className="bar-divider hidden h-4 w-px sm:block" />

                                <OutletSwitcher />

                                <AiAgentFab variant="header" />

                                <div className="bar-divider hidden h-4 w-px md:block" />

                                <p className="bar-soft hidden text-[10px] font-medium uppercase tracking-[0.16em] md:block">
                                    {userRoles.includes('super-admin')
                                        ? 'Super admin'
                                        : 'Outlet admin'}
                                </p>
                                <div className="grid h-8 w-8 flex-shrink-0 place-items-center border border-[rgba(250,248,243,0.22)] sm:h-9 sm:w-9">
                                    <UserCircle
                                        size={15}
                                        strokeWidth={1.5}
                                        className="opacity-75"
                                    />
                                </div>
                            </div>

                            {performanceMode && (
                                <div
                                    className="absolute bottom-0 left-0 right-0 z-30 h-0.5 bg-[#f5a81c]"
                                    title="Performance mode active"
                                />
                            )}
                        </header>
                    )}

                    <main
                        className={`relative flex-1 ${isAiPage ? 'h-[calc(100dvh-4rem)] overflow-hidden bg-background p-0' : isPromocodePage ? 'overflow-y-auto bg-background p-0' : 'overflow-y-auto bg-background p-6'}`}
                    >
                        <div
                            className={`relative z-10 w-full ${isAiPage ? 'h-full' : ''}`}
                        >
                            <React.Suspense
                                fallback={
                                    <div className="flex h-full min-h-[50vh] w-full flex-col items-center justify-center gap-4">
                                        <LumaSpin size="lg" />
                                        <p className="text-[12px] text-muted-foreground">
                                            Loading…
                                        </p>
                                    </div>
                                }
                            >
                                {/* A page arrives rather than appearing. Keyed on the
                                route so it plays on every navigation, and kept
                                inside Suspense so the spinner does not dissolve
                                into the content underneath it. */}
                                <motion.div
                                    key={location.pathname}
                                    initial={pageIn.initial}
                                    animate={pageIn.animate}
                                    transition={pageIn.transition}
                                    className={isAiPage ? 'h-full' : ''}
                                >
                                    {currentOutlet}
                                </motion.div>
                            </React.Suspense>
                        </div>
                    </main>
                </div>
            </div>
        </MotionConfig>
    );
};

export default AdminLayout;
