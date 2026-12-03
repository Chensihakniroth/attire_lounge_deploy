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
import { usePOS } from './POSContext';
import { useTheme } from '../admin/ThemeContext';
import { useAdmin } from '../admin/AdminContext';
import { useConfirm } from '@/components/ui/confirm-dialog';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';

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
        <header className="relative z-50 flex h-14 shrink-0 items-center gap-4 border-b border-border bg-card px-4">
            {/* Outlet & Admin Switcher */}
            <div className="flex shrink-0 items-center gap-3">
                {outletData.logo ? (
                    <img
                        src={outletData.logo}
                        alt={outletData.label}
                        className="h-7 w-auto object-contain opacity-90"
                    />
                ) : (
                    <span className="text-[13px] text-foreground">
                        {outletData.label}
                    </span>
                )}
                <span className={MICRO}>POS</span>

                <span aria-hidden className="h-5 w-px bg-border" />

                <button
                    onClick={handleAdminSwitch}
                    className="inline-flex h-8 items-center gap-1.5 border border-border px-2.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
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
                            className={`group flex shrink-0 items-center border transition-colors duration-150 ${
                                active
                                    ? 'border-border bg-secondary'
                                    : 'border-transparent hover:bg-secondary/60'
                            }`}
                        >
                            <button
                                onClick={() => setActiveTabIndex(index)}
                                className="flex items-center gap-2 py-1.5 pl-2.5 pr-1 text-[10.5px] uppercase tracking-[0.12em]"
                            >
                                <span className="font-mono tabular-nums text-muted-foreground">
                                    #{(index + 1).toString().padStart(2, '0')}
                                </span>
                                <span
                                    className={
                                        tab.isRefundMode
                                            ? 'text-destructive'
                                            : active
                                              ? 'text-foreground'
                                              : 'text-muted-foreground'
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
                                        className="text-muted-foreground"
                                    />
                                )}
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    closeTab(index);
                                }}
                                aria-label={`Close tab ${index + 1}`}
                                className="mr-1.5 grid h-5 w-5 place-items-center text-muted-foreground/60 transition-colors duration-150 hover:text-destructive"
                            >
                                <X size={11} strokeWidth={2.2} />
                            </button>
                        </span>
                    );
                })}

                <button
                    onClick={addNewTab}
                    title="Add a sale tab"
                    className="ml-1 grid h-8 w-8 shrink-0 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                >
                    <Plus size={13} strokeWidth={1.8} />
                </button>
            </div>

            {/* Right Side Actions */}
            <div className="flex shrink-0 items-center gap-3">
                <div className="hidden text-right lg:block">
                    <p className="text-[10.5px] uppercase tracking-[0.14em] text-foreground">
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
                    className="hidden h-5 w-px bg-border lg:block"
                />

                <button
                    onClick={() => setIsHistoryOpen(true)}
                    title="Invoice history"
                    className="grid h-8 w-8 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                >
                    <History size={14} strokeWidth={1.8} />
                </button>

                <button
                    onClick={toggleDarkMode}
                    title={isDarkMode ? 'Light' : 'Dark'}
                    className="grid h-8 w-8 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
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
                            ? 'border-destructive/40 text-destructive'
                            : 'border-border text-muted-foreground'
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
