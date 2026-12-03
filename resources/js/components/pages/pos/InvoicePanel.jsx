import React, { useState, useMemo } from 'react';
import { X, Wallet, Undo2 } from 'lucide-react';
import InlineCustomerSearch from './InlineCustomerSearch';
import PaymentModal from './PaymentModal';
import SpendProgressBar from './SpendProgressBar';
import { usePOS } from './POSContext';
import { useAdmin } from '../admin/AdminContext';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const MONEY = (value) =>
    `$${Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const InvoicePanel = () => {
    const { activeOutlet } = useAdmin();
    const { activeTab, clearInvoice, totals, updateNote, updateCartDiscount } =
        usePOS();
    const [showPaymentModal, setShowPaymentModal] = useState(false);

    const discountValue = activeTab.cartDiscount?.value || 0;
    const discountType = activeTab.cartDiscount?.type || 'percentage';

    return (
        <div className="flex h-full flex-1 flex-col border-l border-border bg-background font-sans">
            {/* Customer Section */}
            {['attire_lounge', 'nile'].includes(activeOutlet) && (
                <div className="border-b border-border px-4 py-3.5">
                    {!activeTab.customer ? (
                        <InlineCustomerSearch />
                    ) : (
                        <div className="flex items-start gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center border border-border font-serif text-[15px] text-foreground">
                                {activeTab.customer.name.charAt(0)}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-2">
                                    <span className="truncate text-[13.5px] text-foreground">
                                        {activeTab.customer.name}
                                    </span>
                                    {activeTab.customer.is_vip && (
                                        <span className="border border-primary/40 px-1 py-px text-[9px] uppercase tracking-[0.14em] text-primary">
                                            VIP
                                        </span>
                                    )}
                                </span>
                                <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                                    {activeTab.customer.phone ||
                                        activeTab.customer.email ||
                                        'No contact'}
                                </span>
                            </span>
                            <button
                                onClick={clearInvoice}
                                title="Detach the customer"
                                className="grid h-7 w-7 shrink-0 place-items-center border border-transparent text-muted-foreground transition-colors duration-150 hover:border-border hover:text-foreground"
                            >
                                <X size={13} strokeWidth={1.8} />
                            </button>
                        </div>
                    )}

                    {activeTab.customer && (
                        <div className="mt-3">
                            <SpendProgressBar
                                currentSpend={totals.productSubtotal}
                                isVip={activeTab.customer?.is_vip}
                            />
                        </div>
                    )}
                </div>
            )}

            {/* Totals & Checkout */}
            <div className="mt-auto space-y-4 border-t border-border bg-card px-4 py-4">
                <div className="space-y-2.5">
                    <div className="flex items-baseline justify-between">
                        <span className={MICRO}>Product subtotal</span>
                        <span className="font-mono text-[13px] tabular-nums text-foreground">
                            {MONEY(totals.productSubtotal)}
                        </span>
                    </div>

                    {/* Manual Discount Input */}
                    {!activeTab.isRefundMode && (
                        <div className="flex items-center justify-between">
                            <span className={MICRO}>Discount</span>
                            <span className="flex items-center border border-border">
                                <button
                                    onClick={() =>
                                        updateCartDiscount(
                                            discountType === 'percentage'
                                                ? 'fixed'
                                                : 'percentage',
                                            discountValue
                                        )
                                    }
                                    title={
                                        discountType === 'percentage'
                                            ? 'Switch to a fixed amount'
                                            : 'Switch to a percentage'
                                    }
                                    className={`grid h-8 w-8 place-items-center font-mono text-[12px] transition-colors duration-150 ${
                                        discountValue > 0
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                                    }`}
                                >
                                    {discountType === 'percentage' ? '%' : '$'}
                                </button>
                                <input
                                    type="number"
                                    min="0"
                                    max={
                                        discountType === 'percentage'
                                            ? 100
                                            : undefined
                                    }
                                    placeholder="0"
                                    value={activeTab.cartDiscount?.value || ''}
                                    onChange={(e) => {
                                        const rawValue =
                                            parseFloat(e.target.value) || 0;
                                        const val =
                                            discountType === 'percentage'
                                                ? Math.min(
                                                      100,
                                                      Math.max(0, rawValue)
                                                  )
                                                : Math.max(0, rawValue);
                                        updateCartDiscount(discountType, val);
                                    }}
                                    className={`h-8 w-16 bg-transparent px-2 text-right font-mono text-[13px] tabular-nums outline-none [appearance:textfield] ${
                                        discountValue > 0
                                            ? 'text-foreground'
                                            : 'text-muted-foreground/60 focus:text-foreground'
                                    }`}
                                />
                            </span>
                        </div>
                    )}

                    {totals.manualDiscountAmount > 0 && (
                        <div className="flex items-baseline justify-between">
                            <span className="text-[10.5px] uppercase tracking-[0.14em] text-primary">
                                Discount applied (
                                {totals.cartDiscountType === 'percentage'
                                    ? `${totals.cartDiscountValue}%`
                                    : `$${totals.cartDiscountValue}`}
                                )
                            </span>
                            <span className="font-mono text-[13px] tabular-nums text-primary">
                                -{MONEY(totals.manualDiscountAmount)}
                            </span>
                        </div>
                    )}

                    {totals.serviceSubtotal > 0 && (
                        <div className="flex items-baseline justify-between">
                            <span className="text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
                                Service add-ons
                            </span>
                            <span className="font-mono text-[13px] tabular-nums text-foreground">
                                +{MONEY(totals.serviceSubtotal)}
                            </span>
                        </div>
                    )}

                    <div className="h-px bg-border" />

                    <div className="flex items-end justify-between gap-3 pt-0.5">
                        <span>
                            <span className="block text-[10.5px] uppercase tracking-[0.18em] text-muted-foreground">
                                {activeTab.isRefundMode
                                    ? 'Refund amount'
                                    : 'Total'}
                            </span>
                        </span>
                        <span
                            className={`font-mono text-[30px] leading-none tabular-nums ${
                                activeTab.isRefundMode
                                    ? 'text-destructive'
                                    : 'text-foreground'
                            }`}
                        >
                            {MONEY(totals.finalTotal)}
                        </span>
                    </div>

                    {/* KHR Conversion */}
                    <div className="flex items-baseline justify-between">
                        <span className={MICRO}>Khmer riel</span>
                        <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                            ៛
                            {Math.round(
                                totals.finalTotal * 4100
                            ).toLocaleString()}
                        </span>
                    </div>

                    <div className="flex items-baseline justify-between border-t border-border pt-2">
                        <span
                            className={`text-[10.5px] uppercase tracking-[0.14em] ${
                                totals.changeDue > 0
                                    ? 'text-foreground'
                                    : 'text-muted-foreground'
                            }`}
                        >
                            {activeTab.isRefundMode
                                ? 'Return balance'
                                : totals.changeDue > 0
                                  ? 'Change due'
                                  : 'Awaiting payment'}
                        </span>
                        <span className="font-mono text-[13px] tabular-nums text-foreground">
                            {MONEY(totals.changeDue)}
                        </span>
                    </div>
                </div>

                {/* Checkout */}
                <div className="space-y-3">
                    <button
                        disabled={activeTab.cartItems.length === 0}
                        onClick={() => setShowPaymentModal(true)}
                        className={`flex h-14 w-full items-center justify-center gap-2.5 text-[11.5px] uppercase tracking-[0.2em] transition-colors duration-150 ${
                            activeTab.cartItems.length > 0
                                ? activeTab.isRefundMode
                                    ? 'bg-destructive text-primary-foreground hover:opacity-90'
                                    : 'bg-primary text-primary-foreground hover:opacity-90'
                                : 'cursor-not-allowed border border-border text-muted-foreground'
                        }`}
                    >
                        {activeTab.isRefundMode ? (
                            <Undo2 size={15} strokeWidth={1.8} />
                        ) : (
                            <Wallet size={15} strokeWidth={1.8} />
                        )}
                        {activeTab.isRefundMode ? 'Process refund' : 'Checkout'}
                    </button>

                    {/* Note Input */}
                    <input
                        type="text"
                        placeholder="Order note"
                        className="w-full border-0 border-b border-border bg-transparent py-2 text-[11.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/60 focus:border-foreground/30"
                        value={activeTab.note || ''}
                        onChange={(e) => updateNote(e.target.value)}
                    />
                </div>
            </div>

            {showPaymentModal && (
                <PaymentModal onClose={() => setShowPaymentModal(false)} />
            )}
        </div>
    );
};

export default InvoicePanel;
