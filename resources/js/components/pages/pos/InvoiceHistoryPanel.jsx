import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { printReceipt } from './ThermalReceipt';
import { 
    X, 
    Search, 
    Calendar, 
    Filter, 
    Receipt, 
    History,
    ChevronRight, 
    RefreshCcw, 
    CheckCircle, 
    Clock,
    User,
    ArrowUpRight,
    Undo2,
    Check,
    Copy,
    Printer
} from 'lucide-react';
import { usePOS } from './POSContext';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import DatePicker from '@/components/ui/DatePicker';
import { useAdmin } from '../admin/AdminContext';

const InvoiceHistoryPanel = ({ onClose }) => {
    const { loadInvoiceIntoCart, cloneInvoiceIntoCart, setIsHistoryOpen } = usePOS();
    const { activeOutlet, OUTLET_CONFIG } = useAdmin();
    const outletData = OUTLET_CONFIG?.[activeOutlet] || { label: 'Attire Lounge' };
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [search, setSearch] = useState('');


    const fetchHistory = async () => {
        setLoading(true);
        try {
            const response = await axios.get('/api/v1/admin/pos/invoices', {
                params: { date, search }
            });
            setInvoices(response.data.data);
        } catch (err) {
            console.error('Failed to fetch invoice history');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectInvoice = async (invoice) => {
        setLoading(true);
        try {
            const response = await axios.get(`/api/v1/admin/pos/invoices/${invoice.id}`);
            const invoiceData = response.data;
            
            if (!invoiceData) {
                throw new Error('Invoice data is empty');
            }

            loadInvoiceIntoCart(invoiceData);
            onClose();
        } catch (err) {
            console.error('Failed to fetch invoice details:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleRefundInCart = async (invoice) => {
        setLoading(true);
        try {
            const response = await axios.get(`/api/v1/admin/pos/invoices/${invoice.id}`);
            const invoiceData = response.data;
            if (!invoiceData) throw new Error('Invoice data is empty');
            loadInvoiceIntoCart(invoiceData);
            onClose();
        } catch (err) {
            console.error('Failed to fetch invoice for refund:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCloneInvoice = async (invoice) => {
        setLoading(true);
        try {
            const response = await axios.get(`/api/v1/admin/pos/invoices/${invoice.id}`);
            const invoiceData = response.data;
            
            if (!invoiceData) {
                throw new Error('Invoice data is empty');
            }

            cloneInvoiceIntoCart(invoiceData);
            onClose();
        } catch (err) {
            console.error('Failed to fetch invoice details:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleReprintReceipt = async (invoice) => {
        try {
            const response = await axios.get(`/api/v1/admin/pos/invoices/${invoice.id}`);
            const invoiceData = response.data;
            if (!invoiceData) throw new Error('Invoice data is empty');
            printReceipt(invoiceData, activeOutlet);
        } catch (err) {
            console.error('Failed to fetch invoice for reprint:', err);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [date]);

    if (typeof document === 'undefined') return null;

    return createPortal(
        <div className="fixed inset-0 z-[99999] pointer-events-none">
            {/* Backdrop Layer */}
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/40 backdrop-blur-xl pointer-events-auto"
            />

            {/* Sidebar Panel */}
            <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                className="absolute inset-y-0 right-0 w-full max-w-md bg-white dark:bg-background shadow-none border-l border-black/5 dark:border-white/10 flex flex-col font-sans pointer-events-auto"
            >
                {/* Header */}
                <div className="p-6 border-b border-black/5 dark:border-white/10 flex items-center justify-between bg-black/[0.01] dark:bg-white/[0.01]">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-attire-accent/10 border border-attire-accent/20 text-attire-accent">
                            <History size={20} />
                        </div>
                        <div>
                            <h2 className="text-[14px] font-bold uppercase tracking-[0.3em] text-foreground dark:text-white leading-none mb-1">
                                Sales History
                            </h2>
                            <p className="text-[9px] text-gray-500 uppercase tracking-widest">Review past transactions & refunds</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-xl text-gray-400 transition-all">
                        <X size={20} />
                    </button>
                </div>

                {/* Filters Area */}
                <div className="p-6 space-y-4 border-b border-black/5 dark:border-white/5 bg-gray-50/50 dark:bg-white/[0.01]">
                    <DatePicker 
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        placeholder="Filter by date..."
                        inputClassName="bg-white dark:bg-white/[0.03] border-black/10 dark:border-white/10 rounded-xl py-3 text-[11px] font-bold uppercase tracking-widest pl-10"
                    />
                    
                    <div className="relative group">
                        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-attire-accent" />
                        <input 
                            type="text" 
                            placeholder="Search invoice # or customer..."
                            className="w-full bg-white dark:bg-white/[0.03] border border-black/10 dark:border-white/10 rounded-xl py-3 pl-12 pr-4 text-[11px] font-bold uppercase tracking-widest outline-none focus:border-attire-accent/50 text-foreground dark:text-white transition-all shadow-none"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && fetchHistory()}
                        />
                    </div>
                </div>

                {/* List Content */}
                <div className="flex-1 overflow-y-auto attire-scrollbar p-6 space-y-3">
                    {loading ? (
                        <div className="h-full flex items-center justify-center">
                            <RefreshCcw className="animate-spin text-attire-accent" size={24} />
                        </div>
                    ) : invoices.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-8">
                            <div className="w-24 h-24 mb-6 relative">
                                <img 
                                    src={outletData?.logo || "/images/logo.png"} 
                                    alt={outletData?.label || "Attire Lounge"} 
                                    className={`w-full h-full object-contain ${outletData?.logo ? 'brightness-0 invert dark:invert-0 opacity-40 dark:opacity-20' : 'opacity-20 dark:opacity-10 grayscale filter brightness-0 dark:brightness-100'}`} 
                                />
                            </div>
                            <Receipt size={32} className="mb-4 text-gray-300 dark:text-muted-foreground/20" />
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-muted-foreground/40">
                                No records discovered for this date
                            </p>
                        </div>
                    ) : (
                        invoices.map((inv) => (
                            <div 
                                key={inv.id}
                                className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 hover:border-attire-accent/30 transition-all group"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-bold text-foreground dark:text-white uppercase tracking-tighter">
                                            {inv.invoice_number}
                                        </span>
                                        <span className={`px-1.5 py-0.5 rounded text-[7px] font-bold uppercase tracking-widest ${
                                            inv.status === 'completed' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                                        }`}>
                                            {inv.status}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-bold text-attire-accent">
                                        ${parseFloat(inv.grand_total || 0).toLocaleString()}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-[9px] text-gray-500 uppercase tracking-widest">
                                    <div className="flex items-center gap-2">
                                        <User size={10} />
                                        <span>{inv.customer?.name || 'Walk-in Customer'}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock size={10} />
                                        <span>{new Date(inv.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                </div>
                                
                                <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/5 flex justify-end items-center gap-4">
                                    <button 
                                        onClick={() => handleReprintReceipt(inv)}
                                        className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.2em] text-gray-400 hover:text-attire-accent hover:scale-105 transition-all"
                                    >
                                        <Printer size={10} /> Reprint
                                    </button>
                                    <button 
                                        onClick={() => handleCloneInvoice(inv)}
                                        className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.2em] text-gray-400 hover:text-attire-accent hover:scale-105 transition-all"
                                    >
                                        <Copy size={10} /> Clone 
                                    </button>
                                    <button 
                                        disabled={inv.status === 'refunded'}
                                        onClick={() => handleRefundInCart(inv)}
                                        className={`flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.2em] transition-all ${
                                            inv.status === 'refunded'
                                                ? 'text-gray-300 dark:text-white/20 cursor-not-allowed'
                                                : 'text-red-500 hover:scale-105'
                                        }`}
                                    >
                                        <Undo2 size={10} /> {inv.status === 'refunded' ? 'Refunded' : 'Refund'}
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>


            </motion.div>
        </div>,
        document.body
    );
};

export default InvoiceHistoryPanel;
