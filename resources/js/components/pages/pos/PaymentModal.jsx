import React, { useState, useEffect } from 'react';
import {
    X,
    CreditCard,
    Banknote,
    QrCode,
    Wallet,
    Check,
    Loader2,
    AlertCircle,
    Undo2,
} from 'lucide-react';
import axios from 'axios';
import { usePOS } from './POSContext';
import { useAdmin } from '../admin/AdminContext';
import ModernModal from '../../common/ModernModal';
import { printReceipt } from './ThermalReceipt';
import Notice from '../../common/Notice';

const roundCurrency = (val) =>
    Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';
const MONEY = (value) =>
    `$${Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const PaymentModal = ({ onClose }) => {
    const { activeTab, closeTab, activeTabIndex, updatePayments, totals } =
        usePOS();
    const { activeOutlet } = useAdmin();
    const payments = activeTab.payments || [];
    const currentPaid = roundCurrency(totals.currentPaid ?? 0);
    const finalTotal = roundCurrency(totals.finalTotal ?? 0);
    const remaining = roundCurrency(
        totals.remaining !== undefined
            ? totals.remaining
            : Math.max(0, finalTotal - currentPaid)
    );
    const noPaymentRequired = finalTotal <= 0.005;
    const isFullyPaid = remaining <= 0.005;
    const [currentMethod, setCurrentMethod] = useState('Cash');
    const [amountInput, setAmountInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [createdInvoice, setCreatedInvoice] = useState(null);
    const [printError, setPrintError] = useState(null);

    const paymentMethods = [
        { name: 'Cash', icon: <Banknote size={15} strokeWidth={1.8} /> },
        { name: 'Card', icon: <CreditCard size={15} strokeWidth={1.8} /> },
        { name: 'ABA', icon: <QrCode size={15} strokeWidth={1.8} /> },
        { name: 'ACLEDA', icon: <QrCode size={15} strokeWidth={1.8} /> },
        { name: 'True MONEY', icon: <Wallet size={15} strokeWidth={1.8} /> },
        { name: 'FOODPANDA', icon: <Wallet size={15} strokeWidth={1.8} /> },
        { name: 'GRAB', icon: <Wallet size={15} strokeWidth={1.8} /> },
        { name: 'WOWNOW', icon: <Wallet size={15} strokeWidth={1.8} /> },
        { name: 'Deposit', icon: <Wallet size={15} strokeWidth={1.8} /> },
    ];

    useEffect(() => {
        setAmountInput(
            noPaymentRequired ? '' : parseFloat(remaining.toFixed(2)).toString()
        );
    }, [remaining, noPaymentRequired]);

    const addPayment = () => {
        if (noPaymentRequired) return;

        const amount = parseFloat(amountInput);
        if (isNaN(amount) || amount <= 0) return;

        // Allow overpayment for Cash only
        const actualAmount =
            currentMethod === 'Cash'
                ? roundCurrency(amount)
                : roundCurrency(Math.min(amount, remaining));

        updatePayments([
            ...payments,
            { method: currentMethod, amount: actualAmount },
        ]);
        setAmountInput('');
    };

    const removePayment = (index) => {
        updatePayments(payments.filter((_, i) => i !== index));
    };

    const handleCheckout = async () => {
        if (loading) return;

        if (!activeTab.isRefundMode && currentPaid + 0.005 < finalTotal) {
            setError('Please pay the full amount before checking out.');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            if (activeTab.isRefundMode) {
                // Refund Logic — filter only selected items (qty > 0)
                const refundItems = activeTab.cartItems.filter(
                    (item) => item.quantity > 0
                );

                if (refundItems.length === 0) {
                    setError('Please select at least one item to refund.');
                    setLoading(false);
                    return;
                }

                const originalItems = activeTab.originalInvoice.items;

                // Smarter Full Refund check: check if every original item is selected with its MAX quantity
                const isFull =
                    originalItems.length === refundItems.length &&
                    refundItems.every(
                        (item) => item.quantity === item.max_quantity
                    );

                const payload = {
                    type: isFull ? 'full' : 'partial',
                    items: refundItems.map((i) => ({
                        id: i.original_item_id,
                        quantity: i.quantity,
                    })),
                    reason: activeTab.note || 'Refund processed via POS Ledger',
                };

                const response = await axios.post(
                    `/api/v1/admin/pos/invoices/${activeTab.originalInvoice.id}/refund`,
                    payload
                );
                console.log('POS Refund Response:', response.data);
                const refundInvoiceData =
                    response.data.invoice || response.data;
                setCreatedInvoice(refundInvoiceData);
                setSuccess(true);

                setTimeout(() => {
                    console.log(
                        'Triggering Refund Print via iframe:',
                        refundInvoiceData
                    );
                    printReceipt(
                        refundInvoiceData,
                        activeOutlet,
                        true,
                        {
                            items: activeTab.cartItems.filter(
                                (item) => item.quantity > 0
                            ),
                            total: totals.finalTotal,
                        },
                        setPrintError
                    );
                }, 1000);
                return;
            }

            // Standard Sale Logic
            const methodMap = {
                Cash: 'cash',
                Card: 'card',
                ABA: 'aba',
                ACLEDA: 'acleda',
                'True MONEY': 'true_money',
                FOODPANDA: 'foodpanda',
                GRAB: 'grab',
                WOWNOW: 'wownow',
                Deposit: 'deposit',
            };

            const discountTypeMap = {
                none: 'none',
                percentage: 'percent',
                price: 'amount',
            };

            // Map cart-level discount type to backend format
            const cartDiscount = activeTab.cartDiscount || {
                type: 'percentage',
                value: 0,
            };
            const cartDiscountType =
                cartDiscount.type === 'fixed' ? 'fixed' : 'percentage';

            const payload = {
                customer_profile_id: activeTab.customer?.id,
                discount_type: cartDiscountType,
                discount_value: cartDiscount.value || 0,
                items: activeTab.cartItems.map((item) => {
                    const customizations = [];
                    if (activeOutlet === 'caffeine' && !item.is_service) {
                        const sugar = item.sugar_level || '100%';
                        customizations.push(`Sugar: ${sugar}`);
                        const milk = item.milk_type || 'Oat';
                        if (milk !== 'None') {
                            customizations.push(`Milk: ${milk}`);
                        }
                    }
                    const variant = [item.product_variant, ...customizations]
                        .filter(Boolean)
                        .join(' | ');

                    return {
                        product_id: item.product_id,
                        product_name: item.product_name,
                        product_variant: variant,
                        product_sku: item.product_sku,
                        is_service: item.is_service,
                        quantity: item.quantity,
                        unit_price: item.unit_price,
                        discount_type:
                            discountTypeMap[item.discount_type] || 'none',
                        discount_value: item.discount_value,
                        gift_wrap: item.gift_wrap,
                    };
                }),
                payments: payments.map((p) => ({
                    method: methodMap[p.method] || p.method.toLowerCase(),
                    amount: p.amount,
                })),
                notes: activeTab.notes,
            };

            const response = await axios.post(
                '/api/v1/admin/pos/invoices',
                payload
            );
            console.log('POS Checkout Response:', response.data);
            const invoiceData = response.data.data || response.data;
            setCreatedInvoice(invoiceData);
            setSuccess(true);

            // Auto-print receipt via iframe injection
            setTimeout(() => {
                console.log(
                    'Triggering Print via iframe with data:',
                    invoiceData
                );
                printReceipt(
                    invoiceData,
                    activeOutlet,
                    false,
                    null,
                    setPrintError
                );
            }, 1000);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    `Failed to process ${activeTab.isRefundMode ? 'refund' : 'checkout'}. Please try again.`
            );
        } finally {
            setLoading(false);
        }
    };

    const canConfirm = (isFullyPaid || activeTab.isRefundMode) && !loading;

    return (
        <ModernModal
            isOpen={true}
            onClose={onClose}
            maxWidth={success ? 'max-w-md' : 'max-w-4xl'}
            showCloseButton={!success}
        >
            {success ? (
                <div className="space-y-6 p-8 text-center">
                    <span className="mx-auto grid h-16 w-16 place-items-center border border-border bg-secondary">
                        <Check
                            size={28}
                            strokeWidth={1.8}
                            className="text-primary"
                        />
                    </span>

                    <div>
                        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7a5c40] dark:text-[#b18a62]">
                            {activeTab.isRefundMode ? 'Refund' : 'Sale'}
                        </p>
                        <h2 className="mt-2 font-serif text-[26px] leading-tight text-foreground">
                            {activeTab.isRefundMode
                                ? 'Refund processed'
                                : 'Sale complete'}
                        </h2>
                        <p className="mt-1.5 font-mono text-[11.5px] text-muted-foreground">
                            {activeTab.isRefundMode
                                ? `Invoice ${activeTab.originalInvoice?.invoice_number} updated`
                                : `Invoice ${createdInvoice?.invoice_number}`}
                        </p>
                    </div>

                    <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                        {activeTab.isRefundMode
                            ? "The refund is on the ledger. Stock and the day's takings have been updated."
                            : 'The sale is on the ledger. Stock has been adjusted and the invoice recorded.'}
                    </p>

                    {activeTab.customer?.is_vip && (
                        <p className="border-l-2 border-l-primary bg-secondary px-3 py-2 text-left text-[11.5px] text-foreground">
                            VIP customer · the spend tier applies to this sale
                        </p>
                    )}

                    {printError && (
                        <Notice tone="error" className="text-left">
                            {printError}
                        </Notice>
                    )}

                    <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
                        <button
                            onClick={() => {
                                setPrintError(null);
                                printReceipt(
                                    createdInvoice,
                                    activeOutlet,
                                    activeTab.isRefundMode,
                                    activeTab.isRefundMode
                                        ? {
                                              items: activeTab.cartItems.filter(
                                                  (item) => item.quantity > 0
                                              ),
                                              total: totals.finalTotal,
                                          }
                                        : null,
                                    setPrintError
                                );
                            }}
                            className="h-10 border border-border px-4 text-[10.5px] uppercase tracking-[0.14em] text-foreground transition-colors duration-150 hover:bg-secondary"
                        >
                            Reprint receipt
                        </button>
                        <button
                            onClick={() => {
                                closeTab(activeTabIndex);
                                onClose();
                            }}
                            className="h-10 bg-primary px-4 text-[10.5px] uppercase tracking-[0.14em] text-primary-foreground transition-colors duration-150 hover:opacity-90"
                        >
                            Close terminal
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex max-h-[90vh] flex-col md:flex-row">
                    {/* Left: Summary & Payment Input */}
                    <div className="flex flex-1 flex-col border-b border-border p-5 md:border-b-0 md:border-r">
                        <div className="mb-4 flex items-center gap-2.5 border-b border-border pb-3">
                            <span
                                className={`grid h-8 w-8 shrink-0 place-items-center border ${
                                    activeTab.isRefundMode
                                        ? 'border-destructive/40 text-destructive'
                                        : 'border-border text-muted-foreground'
                                }`}
                            >
                                {activeTab.isRefundMode ? (
                                    <Undo2 size={15} strokeWidth={1.8} />
                                ) : (
                                    <Wallet size={15} strokeWidth={1.8} />
                                )}
                            </span>
                            <span>
                                <span className="block text-[13px] text-foreground">
                                    {activeTab.isRefundMode
                                        ? 'Refund'
                                        : 'Payment'}
                                </span>
                                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                    {activeTab.isRefundMode
                                        ? 'Check the items, then confirm'
                                        : 'Choose a method and add the amount'}
                                </span>
                            </span>
                        </div>

                        {activeTab.isRefundMode ? (
                            <div className="flex flex-1 flex-col items-start justify-center gap-3 py-8">
                                <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                                    Returning{' '}
                                    <span className="font-mono text-foreground">
                                        {MONEY(totals.finalTotal)}
                                    </span>{' '}
                                    to the customer. The items and quantities on
                                    the ledger are what gets refunded.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="mb-4 grid grid-cols-3 gap-px border border-border bg-border">
                                    {paymentMethods.map((method) => {
                                        const selected =
                                            currentMethod === method.name;
                                        return (
                                            <button
                                                key={method.name}
                                                onClick={() =>
                                                    setCurrentMethod(
                                                        method.name
                                                    )
                                                }
                                                className={`flex flex-col items-center justify-center gap-1.5 bg-card py-3 transition-colors duration-150 ${
                                                    selected
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'text-muted-foreground hover:text-foreground'
                                                }`}
                                            >
                                                {method.icon}
                                                <span className="text-[9.5px] uppercase tracking-[0.08em]">
                                                    {method.name}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="mt-auto">
                                    <p className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                                        {noPaymentRequired
                                            ? 'Payment not required'
                                            : 'Amount received'}
                                    </p>
                                    {noPaymentRequired ? (
                                        <p className="border-l-2 border-l-primary bg-secondary px-3 py-2.5 text-[12px] text-foreground">
                                            The discount covers this order.
                                            Nothing to collect.
                                        </p>
                                    ) : (
                                        <div className="flex items-stretch border border-border transition-colors duration-150 focus-within:border-foreground/30">
                                            <span className="grid w-8 shrink-0 place-items-center border-r border-border font-mono text-[15px] text-muted-foreground">
                                                $
                                            </span>
                                            <input
                                                type="number"
                                                placeholder="0.00"
                                                className="h-12 min-w-0 flex-1 bg-transparent px-3 font-mono text-[24px] tabular-nums text-foreground outline-none placeholder:text-muted-foreground/40 [appearance:textfield]"
                                                value={amountInput}
                                                onChange={(e) =>
                                                    setAmountInput(
                                                        e.target.value
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter')
                                                        addPayment();
                                                }}
                                            />
                                            <button
                                                onClick={addPayment}
                                                className="shrink-0 border-l border-border px-4 text-[10.5px] uppercase tracking-[0.14em] text-foreground transition-colors duration-150 hover:bg-secondary"
                                            >
                                                Add
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {error && (
                            <p className="mt-4 border-l-2 border-l-destructive bg-secondary px-3 py-2 text-[12px] text-destructive">
                                {error}
                            </p>
                        )}
                    </div>

                    {/* Right: Checkout Summary */}
                    <div className="flex w-full flex-col bg-card p-5 md:w-[340px]">
                        <p
                            className={`mb-3 border-b border-border pb-2 ${MICRO}`}
                        >
                            Summary
                        </p>

                        <div className="flex-1 space-y-2.5">
                            <div className="flex items-baseline justify-between">
                                <span className={MICRO}>Product subtotal</span>
                                <span className="font-mono text-[13px] tabular-nums text-foreground">
                                    {MONEY(totals.productSubtotal)}
                                </span>
                            </div>

                            {totals.manualDiscountAmount > 0 && (
                                <div className="flex items-baseline justify-between">
                                    <span className="text-[10.5px] uppercase tracking-[0.18em] text-primary">
                                        Discount (
                                        {totals.cartDiscountType ===
                                        'percentage'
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
                                    <span className={MICRO}>
                                        Service add-ons
                                    </span>
                                    <span className="font-mono text-[13px] tabular-nums text-foreground">
                                        +{MONEY(totals.serviceSubtotal)}
                                    </span>
                                </div>
                            )}

                            <div className="h-px bg-border" />

                            <div className="flex items-end justify-between">
                                <span className={MICRO}>
                                    {activeTab.isRefundMode
                                        ? 'To refund'
                                        : 'Total payable'}
                                </span>
                                <span
                                    className={`font-mono text-[22px] leading-none tabular-nums ${
                                        activeTab.isRefundMode
                                            ? 'text-destructive'
                                            : 'text-foreground'
                                    }`}
                                >
                                    {MONEY(totals.finalTotal)}
                                </span>
                            </div>

                            <div className="h-px bg-border" />

                            <div>
                                <p className={`mb-2 ${MICRO}`}>
                                    Payments applied
                                </p>
                                {payments.length === 0 ? (
                                    <p className="text-[11.5px] text-muted-foreground/70">
                                        None yet
                                    </p>
                                ) : (
                                    <div className="space-y-px">
                                        {payments.map((p, idx) => (
                                            <div
                                                key={idx}
                                                className="group flex items-center justify-between border-b border-border py-1.5 last:border-0"
                                            >
                                                <span className="flex items-baseline gap-2">
                                                    <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                                                        {p.method}
                                                    </span>
                                                    <span className="font-mono text-[12.5px] tabular-nums text-foreground">
                                                        {MONEY(p.amount)}
                                                    </span>
                                                </span>
                                                <button
                                                    onClick={() =>
                                                        removePayment(idx)
                                                    }
                                                    aria-label={`Remove ${p.method} payment`}
                                                    className="grid h-6 w-6 place-items-center border border-transparent text-muted-foreground transition-colors duration-150 hover:border-destructive/40 hover:text-destructive"
                                                >
                                                    <X
                                                        size={11}
                                                        strokeWidth={2}
                                                    />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-4 space-y-3 border-t border-border pt-3">
                            <div className="flex items-end justify-between">
                                <span className={MICRO}>Remaining</span>
                                <span className="font-mono text-[24px] leading-none tabular-nums text-foreground">
                                    {MONEY(remaining)}
                                </span>
                            </div>
                            <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                                {noPaymentRequired
                                    ? 'Nothing to pay'
                                    : isFullyPaid
                                      ? 'Fully paid'
                                      : 'Waiting for payment'}
                            </p>

                            <button
                                disabled={!canConfirm}
                                onClick={handleCheckout}
                                className={`flex h-12 w-full items-center justify-center gap-2 text-[11.5px] uppercase tracking-[0.18em] transition-colors duration-150 ${
                                    canConfirm
                                        ? activeTab.isRefundMode
                                            ? 'bg-destructive text-primary-foreground hover:opacity-90'
                                            : 'bg-primary text-primary-foreground hover:opacity-90'
                                        : 'cursor-not-allowed border border-border text-muted-foreground'
                                }`}
                            >
                                {loading ? (
                                    <Loader2
                                        className="animate-spin"
                                        size={17}
                                    />
                                ) : (
                                    <>
                                        {activeTab.isRefundMode ? (
                                            <Undo2
                                                size={14}
                                                strokeWidth={1.8}
                                            />
                                        ) : (
                                            <Check
                                                size={14}
                                                strokeWidth={1.8}
                                            />
                                        )}
                                        {activeTab.isRefundMode
                                            ? 'Confirm refund'
                                            : 'Complete order'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ModernModal>
    );
};

export default PaymentModal;
