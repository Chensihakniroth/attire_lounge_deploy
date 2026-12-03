import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    History,
    Plus,
    X,
    Pause,
    ArrowLeftRight,
    User,
    Sun,
    Moon,
    Undo2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { usePOS } from './POSContext';
import { useTheme } from '../admin/ThemeContext';
import { useAdmin } from '../admin/AdminContext';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { GLIDE, DUR, EASE_OUT } from '@/lib/motion';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#faf8f3]/55';

/**
 * The till's header wears the same navy band as the admin header and the
 * storefront navigation: house ink, cream type, one brass hairline under it.
 *
 * The outlet roundel is navy ink with a cream monogram, so it sits on a bone
 * plate instead of floating on the band, where it would disappear.
 */
const POSHeader = () => {
    const navigate = useNavigate();
    const {
        invoiceTabs,
        activeTabIndex,
        setActiveTabIndex,
        addNewTab,
        closeTab,
        setIsHistoryOpen,
    } = usePOS();
    const { isDarkMode, toggleDarkMode } = useTheme();
    const { activeOutlet, OUTLET_CONFIG } = useAdmin();
    const { confirm } = useConfirm();
    const outletData = OUTLET_CONFIG?.[activeOutlet] || {
        label: 'Attire Lounge',
    };

    // Check if any tab has active content that would be lost on navigation
    const hasActiveContent = useMemo(() => {
        return invoiceTabs.some(
            (tab) => tab.cartItems.length > 0 || tab.customer
        );
    }, [invoiceTabs]);

    const handleAdminSwitch = async () => {
        if (hasActiveContent) {
            const ok = await confirm({
                title: 'Leave the till?',
                message:
                    'A tab still has items or a customer on it. Going to the admin panel clears the current sale.',
                confirmLabel: 'Leave',
                cancelLabel: 'Stay in POS',
                danger: true,
            });
            if (!ok) return;
        }
        navigate('/admin');
    };

    return (
        <header className="brand-bar relative z-50 flex h-14 shrink-0 items-center gap-4 px-4">
            {/* Outlet & Admin Switcher */}
            <div className="flex shrink-0 items-center gap-3">
                {outletData.logo ? (
                    <span className="bar-plate grid h-8 w-8 place-items-center overflow-hidden">
                        <img
                            src={outletData.logo}
                            alt={outletData.label}
                            className="h-7 w-7 object-contain"
                        />
                    </span>
                ) : (
                    <span className="text-[13px] text-[#faf8f3]">
                        {outletData.label}
                    </span>
                )}
                <span className={MICRO}>POS</span>

                <span aria-hidden className="bar-divider h-5 w-px" />

                <button
                    onClick={handleAdminSwitch}
                    className="press bar-ghost inline-flex h-8 items-center gap-1.5 px-2.5 text-[10px] uppercase tracking-[0.14em]"
                >
                    <ArrowLeftRight size={12} strokeWidth={1.8} />
                    Admin
                </button>
            </div>

            {/* Tab Navigation */}
            <div className="noscrollbar flex flex-1 items-center gap-1 overflow-x-auto">
                {invoiceTabs.map((tab, index) => {
                    const active = activeTabIndex === index;
                    return (
                        <span
                            key={tab.id}
                            className={`group press relative flex shrink-0 items-center transition-colors duration-150 ${
                                active
                                    ? ''
                                    : 'hover:bg-[rgba(250,248,243,0.08)]'
                            }`}
                        >
                            {/* The sold tab is a cream chip that travels
                                    from the tab you left to the tab you tapped,
                                    rather than blinking on and off. */}
                            {active && (
                                <motion.span
                                    aria-hidden="true"
                                    layoutId="pos-active-tab"
                                    transition={GLIDE}
                                    className="absolute inset-0 bg-[#faf8f3]"
                                />
                            )}
                            <button
                                onClick={() => setActiveTabIndex(index)}
                                className="relative flex items-center gap-2 py-1.5 pl-2.5 pr-1 text-[10.5px] uppercase tracking-[0.12em]"
                            >
                                <span
                                    className={`font-mono tabular-nums ${
                                        active
                                            ? 'text-[#0d3542]/55'
                                            : 'text-[#faf8f3]/45'
                                    }`}
                                >
                                    #{(index + 1).toString().padStart(2, '0')}
                                </span>
                                <span
                                    className={
                                        tab.isRefundMode && active
                                            ? 'text-destructive'
                                            : tab.isRefundMode
                                              ? 'text-[#f0a2a2]'
                                              : active
                                                ? 'text-[#0d3542]'
                                                : 'text-[#faf8f3]/70'
                                    }
                                >
                                    {tab.isRefundMode
                                        ? 'Refund'
                                        : tab.customer
                                          ? tab.customer.name
                                          : 'New sale'}
                                </span>
                                {tab.status === 'held' && (
                                    <Pause
                                        size={9}
                                        strokeWidth={2}
                                        className={
                                            active
                                                ? 'text-[#0d3542]/60'
                                                : 'text-[#faf8f3]/45'
                                        }
                                    />
                                )}
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    closeTab(index);
                                }}
                                aria-label={`Close tab ${index + 1}`}
                                className={`relative mr-1.5 grid h-5 w-5 place-items-center transition-colors duration-150 ${
                                    active
                                        ? 'text-[#0d3542]/45 hover:text-destructive'
                                        : 'text-[#faf8f3]/35 hover:text-[#f0a2a2]'
                                }`}
                            >
                                <X size={11} strokeWidth={2.2} />
                            </button>
                        </span>
                    );
                })}

                <button
                    onClick={addNewTab}
                    title="Add a sale tab"
                    className="press bar-ghost ml-1 grid h-8 w-8 shrink-0 place-items-center"
                >
                    <Plus size={13} strokeWidth={1.8} />
                </button>
            </div>

            {/* Right Side Actions */}
            <div className="flex shrink-0 items-center gap-3">
                <div className="hidden text-right lg:block">
                    <p className="text-[10.5px] uppercase tracking-[0.14em] text-[#faf8f3]">
                        {new Date().toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                        })}
                    </p>
                    <p className={`${MICRO} mt-0.5`}>Ready for sale</p>
                </div>

                <span
                    aria-hidden
                    className="bar-divider hidden h-5 w-px lg:block"
                />

                <button
                    onClick={() => setIsHistoryOpen(true)}
                    title="Invoice history"
                    className="press bar-ghost grid h-8 w-8 place-items-center"
                >
                    <History size={14} strokeWidth={1.8} />
                </button>

                <button
                    onClick={toggleDarkMode}
                    title={isDarkMode ? 'Light' : 'Dark'}
                    className="press bar-ghost grid h-8 w-8 place-items-center"
                >
                    {isDarkMode ? (
                        <Sun size={14} strokeWidth={1.8} />
                    ) : (
                        <Moon size={14} strokeWidth={1.8} />
                    )}
                </button>

                <span
                    title={
                        invoiceTabs[activeTabIndex]?.isRefundMode
                            ? 'Refund tab'
                            : 'Sale tab'
                    }
                    className={`grid h-8 w-8 place-items-center border ${
                        invoiceTabs[activeTabIndex]?.isRefundMode
                            ? 'border-[#f0a2a2]/45 text-[#f0a2a2]'
                            : 'border-[rgba(250,248,243,0.16)] text-[#faf8f3]/62'
                    }`}
                >
                    {invoiceTabs[activeTabIndex]?.isRefundMode ? (
                        <Undo2 size={14} strokeWidth={1.8} />
                    ) : (
                        <User size={14} strokeWidth={1.8} />
                    )}
                </span>
            </div>
        </header>
    );
};

export default POSHeader;
