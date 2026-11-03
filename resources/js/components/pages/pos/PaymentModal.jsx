import React, { useState, useEffect } from 'react';
import { 
    X, 
    CreditCard, 
    Banknote, 
    QrCode, 
    Wallet, 
    Check, 
    Loader2, 
    Sparkles, 
    ArrowRightCircle,
    AlertCircle,
    Undo2,
} from 'lucide-react';
import axios from 'axios';
import { usePOS } from './POSContext';
import { useAdmin } from '../admin/AdminContext';
import { motion, AnimatePresence } from 'framer-motion';
import ModernModal from '../../common/ModernModal';
import { printReceipt } from './ThermalReceipt';

const roundCurrency = (val) => Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;

const PaymentModal = ({ onClose }) => {
    const { activeTab, closeTab, activeTabIndex, updatePayments, totals } = usePOS();
    const { activeOutlet } = useAdmin();
    const payments = activeTab.payments || [];
    const currentPaid = roundCurrency(totals.currentPaid ?? 0);
    const finalTotal = roundCurrency(totals.finalTotal ?? 0);
    const remaining = roundCurrency(totals.remaining !== undefined ? totals.remaining : Math.max(0, finalTotal - currentPaid));
    const noPaymentRequired = finalTotal <= 0.005;
    const isFullyPaid = remaining <= 0.005;
    const [currentMethod, setCurrentMethod] = useState('Cash');
    const [amountInput, setAmountInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);
    const [createdInvoice, setCreatedInvoice] = useState(null);

    const paymentMethods = [
        { name: 'Cash', icon: <Banknote size={20} /> },
        { name: 'Card', icon: <CreditCard size={20} /> },
        { name: 'ABA', icon: <QrCode size={20} /> },
        { name: 'ACLEDA', icon: <QrCode size={20} /> },
        { name: 'True MONEY', icon: <Wallet size={20} /> },
        { name: 'FOODPANDA', icon: <Wallet size={20} /> },
        { name: 'GRAB', icon: <Wallet size={20} /> },
        { name: 'WOWNOW', icon: <Wallet size={20} /> },
        { name: 'Deposit', icon: <Wallet size={20} /> }
    ];

    useEffect(() => {
        setAmountInput(noPaymentRequired ? '' : parseFloat(remaining.toFixed(2)).toString());
    }, [remaining, noPaymentRequired]);

    const addPayment = () => {
        if (noPaymentRequired) return;

        const amount = parseFloat(amountInput);
        if (isNaN(amount) || amount <= 0) return;

        // Allow overpayment for Cash only
        const actualAmount = currentMethod === 'Cash' ? roundCurrency(amount) : roundCurrency(Math.min(amount, remaining));
        
        updatePayments([...payments, { method: currentMethod, amount: actualAmount }]);
        setAmountInput('');
    };

    const removePayment = (index) => {
        updatePayments(payments.filter((_, i) => i !== index));
    };

    const handleCheckout = async () => {
        if (loading) return;

        if (!activeTab.isRefundMode && (currentPaid + 0.005) < finalTotal) {
            setError('Please pay the full amount before checking out.');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            if (activeTab.isRefundMode) {
                // Refund Logic — filter only selected items (qty > 0)
                const refundItems = activeTab.cartItems.filter(item => item.quantity > 0);
                
                if (refundItems.length === 0) {
                    setError('Please select at least one item to refund.');
                    setLoading(false);
                    return;
                }

                const originalItems = activeTab.originalInvoice.items;
                
                // Smarter Full Refund check: check if every original item is selected with its MAX quantity
                const isFull = originalItems.length === refundItems.length && 
                              refundItems.every(item => item.quantity === item.max_quantity);

                const payload = {
                    type: isFull ? 'full' : 'partial',
                    items: refundItems.map(i => ({
                        id: i.original_item_id,
                        quantity: i.quantity
                    })),
                    reason: activeTab.note || 'Refund processed via POS Ledger'
                };

                const response = await axios.post(`/api/v1/admin/pos/invoices/${activeTab.originalInvoice.id}/refund`, payload);
                console.log('POS Refund Response:', response.data);
                const refundInvoiceData = response.data.invoice || response.data;
                setCreatedInvoice(refundInvoiceData);
                setSuccess(true);
                
                setTimeout(() => {
                    console.log('Triggering Refund Print via iframe:', refundInvoiceData);
                    printReceipt(refundInvoiceData, activeOutlet, true, {
                        items: activeTab.cartItems.filter(item => item.quantity > 0),
                        total: totals.finalTotal
                    });
                }, 1000);
                return;
            }

            // Standard Sale Logic
            const methodMap = {
                'Cash': 'cash',
                'Card': 'card',
                'ABA': 'aba',
                'ACLEDA': 'acleda',
                'True MONEY': 'true_money',
                'FOODPANDA': 'foodpanda',
                'GRAB': 'grab',
                'WOWNOW': 'wownow',
                'Deposit': 'deposit'
            };

            const discountTypeMap = {
                'none': 'none',
                'percentage': 'percent',
                'price': 'amount'
            };

            // Map cart-level discount type to backend format
            const cartDiscount = activeTab.cartDiscount || { type: 'percentage', value: 0 };
            const cartDiscountType = cartDiscount.type === 'fixed' ? 'fixed' : 'percentage';

            const payload = {
                customer_profile_id: activeTab.customer?.id,
                discount_type: cartDiscountType,
                discount_value: cartDiscount.value || 0,
                items: activeTab.cartItems.map(item => {
                    const customizations = [];
                    if (activeOutlet === 'caffeine' && !item.is_service) {
                        const sugar = item.sugar_level || '100%';
                        customizations.push(`Sugar: ${sugar}`);
                        const milk = item.milk_type || 'Oat';
                        if (milk !== 'None') {
                            customizations.push(`Milk: ${milk}`);
                        }
                    }
                    const variant = [item.product_variant, ...customizations].filter(Boolean).join(' | ');

                    return {
                        product_id: item.product_id,
                        product_name: item.product_name,
                        product_variant: variant,
                        product_sku: item.product_sku,
                    is_service: item.is_service,
                    quantity: item.quantity,
                    unit_price: item.unit_price,
                    discount_type: discountTypeMap[item.discount_type] || 'none',
                    discount_value: item.discount_value,
                    gift_wrap: item.gift_wrap
                    };
                }),
                payments: payments.map(p => ({
                    method: methodMap[p.method] || p.method.toLowerCase(),
                    amount: p.amount
                })),
                notes: activeTab.notes
            };

            const response = await axios.post('/api/v1/admin/pos/invoices', payload);
            console.log('POS Checkout Response:', response.data);
            const invoiceData = response.data.data || response.data;
            setCreatedInvoice(invoiceData);
            setSuccess(true);
            
            // Auto-print receipt via iframe injection
            setTimeout(() => {
                console.log('Triggering Print via iframe with data:', invoiceData);
                printReceipt(invoiceData, activeOutlet);
            }, 1000);
        } catch (err) {
            setError(err.response?.data?.message || `Failed to process ${activeTab.isRefundMode ? 'refund' : 'checkout'}. Please try again.`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ModernModal isOpen={true} onClose={onClose} maxWidth={success ? "max-w-md" : "max-w-4xl"} showCloseButton={!success}>
             {success ? (
                <div className="text-center space-y-6 p-10">
                    <div className="w-24 h-24 bg-[#0d3542] dark:bg-[#f5a81c] rounded-full flex items-center justify-center mx-auto shadow-none border border-black/5 dark:border-white/5 relative">
                        <Check size={48} className="text-white dark:text-black" />
                        <motion.div 
                            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.1, 0.3] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="absolute inset-0 bg-[#0d3542] dark:bg-[#f5a81c] rounded-full -z-10"
                        />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-2xl font-serif uppercase tracking-[0.3em] text-gray-900 dark:text-[#c9d1d9]">
                            {activeTab.isRefundMode ? 'Refund Processed' : 'Sale Successful'}
                        </h2>
                        <p className="text-[10px] text-[#0d3542] dark:text-[#f5a81c] font-bold uppercase tracking-widest">
                            {activeTab.isRefundMode ? `Invoice ${activeTab.originalInvoice?.invoice_number} Updated` : `Invoice ${createdInvoice?.invoice_number}`}
                        </p>
                    </div>
                    <p className="text-[12px] text-gray-500 dark:text-[#8b949e]/60 uppercase tracking-widest leading-relaxed">
                        {activeTab.isRefundMode 
                            ? 'The refund ledger has been finalized. Inventory records and financial logs have been updated accordingly.'
                            : 'The transaction has been processed. The inventory has been updated and the sale recorded.'}
                    </p>
                    
                    {activeTab.customer?.is_vip && (
                        <div className="p-4 bg-[#0d3542]/10 dark:bg-[#f5a81c]/10 border border-[#0d3542]/30 dark:border-[#f5a81c]/30 rounded-2xl flex items-center gap-4 text-left">
                            <Sparkles className="text-[#0d3542] dark:text-[#f5a81c]" size={24} />
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-[#0d3542] dark:text-[#f5a81c]">VIP Customer</p>
                                <p className="text-[9px] text-gray-500 dark:text-[#8b949e] uppercase tracking-widest">This customer holds Platinum VIP status</p>
                            </div>
                        </div>
                    )}

                    <div className="pt-4 flex flex-col md:flex-row gap-4 justify-center">
                        <button 
                            onClick={() => printReceipt(
                                createdInvoice, 
                                activeOutlet,
                                activeTab.isRefundMode,
                                activeTab.isRefundMode ? {
                                    items: activeTab.cartItems.filter(item => item.quantity > 0),
                                    total: totals.finalTotal
                                } : null
                            )}
                            className="px-8 py-3 bg-white text-[#0d3542] dark:bg-[#161b22] dark:text-[#f5a81c] border border-black/10 dark:border-[#30363d] text-[10px] font-bold uppercase tracking-widest rounded-xl hover:scale-105 transition-all active:scale-95"
                        >
                            Reprint Receipt
                        </button>
                        <button 
                            onClick={() => {
                                closeTab(activeTabIndex);
                                onClose();
                            }}
                            className="px-8 py-3 bg-black dark:bg-[#0d3542] text-white dark:text-white text-[10px] font-bold uppercase tracking-widest rounded-xl hover:scale-105 transition-all active:scale-95 border border-black/10 dark:border-[#30363d]"
                        >
                            Close Terminal
                        </button>
                    </div>

                    {/* Receipt is now printed via iframe injection — no portal needed */}
                </div>
             ) : (
                <div className="flex flex-col md:flex-row max-h-[90vh]">
                    {/* Left: Summary & Payment Input */}
                    <div className="flex-1 p-8 border-r border-black/5 dark:border-[#30363d] flex flex-col">
                        <div className="flex items-center gap-3 mb-8">
                             <div className={`p-2.5 rounded-2xl border ${activeTab.isRefundMode ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-[#0d3542]/10 dark:bg-[#f5a81c]/10 text-[#0d3542] dark:text-[#f5a81c] border border-[#0d3542]/20 dark:border-[#30363d]'}`}>
                                {activeTab.isRefundMode ? <Undo2 size={20} /> : <Wallet size={20} />}
                            </div>
                            <h2 className="text-[14px] font-bold uppercase tracking-[0.3em] text-gray-900 dark:text-[#c9d1d9]">
                                {activeTab.isRefundMode ? 'Refund Processing' : 'Payment Method'}
                            </h2>
                        </div>

                        {activeTab.isRefundMode ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 py-12">
                                <div className="p-6 rounded-full bg-red-500/5 border border-red-500/10">
                                    <AlertCircle className="text-red-500 opacity-20" size={48} />
                                </div>
                                <div className="space-y-2 max-w-xs">
                                    <h4 className="text-[12px] font-black uppercase tracking-widest text-gray-900 dark:text-white">Refund Authorization</h4>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-widest leading-relaxed">
                                        Returning ${totals.finalTotal.toLocaleString()} to the customer. Please verify items before confirming.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-3 gap-3 mb-8">
                                    {paymentMethods.map(method => (
                                         <button
                                            key={method.name}
                                            onClick={() => setCurrentMethod(method.name)}
                                             className={`flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border transition-all ${
                                                currentMethod === method.name 
                                                    ? 'bg-[#0d3542] border-[#0d3542] text-white dark:bg-[#f5a81c] dark:border-[#f5a81c] dark:text-black shadow-none scale-105 z-10' 
                                                    : 'bg-black/[0.02] dark:bg-[#161b22] border-black/5 dark:border-[#30363d] text-gray-400 dark:text-[#8b949e]/40 hover:border-[#0d3542]/30 dark:hover:border-[#f5a81c]/30'
                                            }`}
                                        >
                                            {method.icon}
                                            <span className="text-[9px] font-bold uppercase tracking-widest">{method.name}</span>
                                        </button>
                                    ))}
                                </div>

                                <div className="space-y-6 mt-auto">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-500 ml-1">
                                            {noPaymentRequired ? 'Payment Not Required' : 'Payment Amount'}
                                        </label>
                                        {noPaymentRequired ? (
                                            <div className="rounded-[1.5rem] border border-emerald-500/20 bg-emerald-500/10 px-6 py-5 text-center">
                                                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-500">No payment required</p>
                                                <p className="mt-1 text-[9px] uppercase tracking-widest text-emerald-500/70">The discount covers this order</p>
                                            </div>
                                        ) : (
                                            <div className="relative group">
                                                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400 dark:text-[#8b949e]/20 group-focus-within:text-[#0d3542] dark:group-focus-within:text-[#f5a81c] transition-colors">$</span>
                                                <input
                                                    type="number"
                                                    placeholder="0.00"
                                                    className="w-full bg-black/[0.02] dark:bg-[#161b22] border border-black/10 dark:border-[#30363d] rounded-[1.5rem] py-6 pl-14 pr-32 text-3xl font-bold tracking-tighter text-gray-900 dark:text-[#c9d1d9] outline-none focus:border-[#0d3542]/50 dark:focus:border-[#f5a81c]/50 focus:bg-[#fdfdfc] dark:focus:bg-[#0d1117] transition-all"
                                                    value={amountInput}
                                                    onChange={(e) => setAmountInput(e.target.value)}
                                                />
                                                <button
                                                    onClick={addPayment}
                                                    className="absolute right-4 top-1/2 -translate-y-1/2 px-6 py-3 bg-[#0d3542] dark:bg-[#f5a81c] text-white dark:text-black text-[9px] font-bold uppercase tracking-widest rounded-xl hover:scale-105 transition-all shadow-none border border-black/5 dark:border-white/5"
                                                >
                                                    Add Payment
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}

                        {error && (
                            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-500 text-[10px] font-bold uppercase tracking-widest animate-shake">
                                <AlertCircle size={14} />
                                {error}
                            </div>
                        )}
                    </div>

                    {/* Right: Checkout Summary */}
                    <div className="w-full md:w-[350px] p-8 bg-black/[0.02] dark:bg-[#0d1117]/50 flex flex-col border-l border-black/5 dark:border-[#30363d]">
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-8">Checkout Summary</h3>
                        
                        <div className="space-y-4 flex-1">
                            <div className="space-y-2">
                                <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-gray-400 dark:text-[#8b949e]/40">
                                    <span>Product Subtotal</span>
                                    <span className="font-bold text-gray-900 dark:text-[#c9d1d9]">${totals.productSubtotal.toLocaleString()}</span>
                                </div>
                                {totals.manualDiscountAmount > 0 && (
                                    <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-attire-accent">
                                        <span>Discount ({totals.cartDiscountType === 'percentage' ? `${totals.cartDiscountValue}%` : `$${totals.cartDiscountValue}`})</span>
                                        <span className="font-bold">-${totals.manualDiscountAmount.toLocaleString()}</span>
                                    </div>
                                )}
                                {totals.serviceSubtotal > 0 && (
                                    <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-[#f5a81c]">
                                        <span>Service Add-ons</span>
                                        <span className="font-bold">+${totals.serviceSubtotal.toLocaleString()}</span>
                                    </div>
                                )}
                            </div>
                            
                            <div className="h-px bg-black/5 dark:bg-[#30363d]" />

                            <div className="flex justify-between items-center text-[10px] uppercase tracking-widest text-gray-400 dark:text-[#8b949e]/40">
                                <span className={`font-black ${activeTab.isRefundMode ? 'text-red-500' : 'text-[#f5a81c]'}`}>
                                    {activeTab.isRefundMode ? 'Amount to Refund' : 'Total Payable'}
                                </span>
                                <span className={`font-black text-[16px] tracking-tighter ${activeTab.isRefundMode ? 'text-red-500' : 'text-gray-900 dark:text-[#c9d1d9]'}`}>
                                    ${totals.finalTotal.toLocaleString()}
                                </span>
                            </div>
                            
                            <div className="h-px bg-black/5 dark:bg-[#30363d]" />
                            
                            <div className="space-y-3">
                                <span className="text-[9px] font-bold uppercase tracking-widest text-gray-500">Payments Applied</span>
                                {payments.length === 0 ? (
                                    <p className="text-[10px] italic text-gray-400 py-4 opacity-50">No payments added yet...</p>
                                ) : (
                                    <div className="space-y-2">
                                        <AnimatePresence mode="popLayout">
                                            {payments.map((p, idx) => (
                                                <motion.div 
                                                    layout
                                                    initial={{ opacity: 0, x: 10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    exit={{ opacity: 0, x: 10 }}
                                                    key={idx} 
                                                    className="flex items-center justify-between p-3 bg-white dark:bg-[#161b22] rounded-xl border border-black/5 dark:border-[#30363d] group"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[9px] font-bold uppercase text-[#f5a81c]">{p.method}</span>
                                                        <span className="text-[11px] font-bold text-gray-900 dark:text-[#c9d1d9]">${p.amount.toLocaleString()}</span>
                                                    </div>
                                                    <button onClick={() => removePayment(idx)} className="p-1.5 opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all">
                                                        <X size={12} />
                                                    </button>
                                                </motion.div>
                                            ))}
                                        </AnimatePresence>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="pt-8 border-t border-black/5 dark:border-[#30363d] space-y-6">
                            <div className="space-y-1 text-right">
                                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-[#8b949e]/40">Remaining Balance</p>
                                <p className={`text-3xl font-bold tracking-tighter ${isFullyPaid ? 'text-green-500' : 'text-gray-900 dark:text-[#c9d1d9]'}`}>
                                    ${remaining.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </p>
                                {noPaymentRequired ? (
                                    <p className="text-[8px] font-bold text-green-500 uppercase tracking-[0.3em]">No payment required</p>
                                ) : isFullyPaid ? (
                                    <p className="text-[8px] font-bold text-green-500 uppercase tracking-[0.3em]">Fully Paid</p>
                                ) : null}
                            </div>

                                 <button 
                                disabled={(!isFullyPaid && !activeTab.isRefundMode) || loading}
                                onClick={handleCheckout}
                                 className={`w-full py-5 rounded-[1.5rem] flex items-center justify-center gap-3 transition-all active:scale-95 relative overflow-hidden group ${
                                    (isFullyPaid || activeTab.isRefundMode) && !loading 
                                        ? (activeTab.isRefundMode 
                                            ? 'bg-red-600 text-white shadow-lg shadow-red-600/20 hover:bg-red-700' 
                                            : 'bg-gradient-to-r from-[#f5a81c] to-[#d48c0a] text-[#0d1117] shadow-2xl shadow-[#f5a81c]/40') 
                                        : 'bg-gray-200 dark:bg-[#161b22] text-gray-400 dark:text-[#8b949e]/40 cursor-not-allowed border border-transparent dark:border-[#30363d]'
                                }`}
                            >
                                {loading ? <Loader2 className="animate-spin" size={20} /> : (
                                    <>
                                        <span className="text-[12px] font-black uppercase tracking-[0.3em] relative z-10">
                                            {activeTab.isRefundMode ? 'Confirm Refund' : 'Complete Order'}
                                        </span>
                                        <ArrowRightCircle size={20} className="relative z-10 group-hover:translate-x-1 transition-transform" />
                                        {(isFullyPaid || activeTab.isRefundMode) && !loading && !activeTab.isRefundMode && (
                                            <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                        )}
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
