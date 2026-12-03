import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, UserPlus, Loader2, Phone } from 'lucide-react';
import axios from 'axios';
import { usePOS } from './POSContext';
import QuickCustomerModal from './QuickCustomerModal';

const InlineCustomerSearch = () => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [searchFailed, setSearchFailed] = useState(false);
    const [isVipModalOpen, setIsVipModalOpen] = useState(false);
    const { attachCustomer } = usePOS();
    const dropdownRef = useRef(null);

    const handleSearch = useCallback(async (val) => {
        if (val.length < 2) {
            setResults([]);
            setShowResults(false);
            return;
        }
        setLoading(true);
        try {
            const token =
                localStorage.getItem('admin_token') ||
                sessionStorage.getItem('admin_token');
            const response = await axios.get(
                `/api/v1/admin/customer-profiles?search=${val}`,
                {
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            const customers = response.data.data || [];
            setResults(customers);
            setShowResults(customers.length > 0);
            setSearchFailed(false);
        } catch (error) {
            console.error('Inline search error:', error);
            // Never leave the previous matches on screen under a new term: on a
            // till that puts the wrong customer on a sale.
            setResults([]);
            setShowResults(false);
            setSearchFailed(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => handleSearch(query), 300);
        return () => clearTimeout(timer);
    }, [query, handleSearch]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setShowResults(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectCustomer = (customer) => {
        attachCustomer(customer);
        setQuery('');
        setResults([]);
        setShowResults(false);
    };

    return (
        <div className="relative w-full" ref={dropdownRef}>
            <div className="flex items-center gap-2">
                <div className="relative flex-1">
                    <Search
                        size={13}
                        strokeWidth={1.8}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                        type="text"
                        placeholder="Find a customer"
                        className="h-9 w-full border border-border bg-card pl-9 pr-8 text-[11.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground/60 focus:border-foreground/30"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            if (e.target.value.length >= 2)
                                setShowResults(true);
                        }}
                        onFocus={() =>
                            query.length >= 2 && setShowResults(true)
                        }
                    />
                    {loading && (
                        <Loader2
                            size={11}
                            className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground"
                        />
                    )}
                </div>

                <button
                    onClick={() => setIsVipModalOpen(true)}
                    title="Add a customer"
                    className="grid h-9 w-9 shrink-0 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                >
                    <UserPlus size={14} strokeWidth={1.8} />
                </button>
            </div>

            {searchFailed && (
                <div
                    role="alert"
                    className="absolute left-0 right-0 top-full z-[150] mt-px border border-border border-l-2 border-l-destructive bg-card px-3 py-2 text-[11.5px] text-foreground"
                >
                    Customer search did not answer. To sell now, add the
                    customer from the plus button, or search again.
                </div>
            )}

            {/* Results Dropdown */}
            {showResults && results.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-[150] mt-px max-h-[300px] overflow-hidden border border-border bg-card shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]">
                    {results.map((customer) => (
                        <button
                            key={customer.id}
                            onClick={() => selectCustomer(customer)}
                            className="flex w-full items-center gap-2.5 border-b border-border px-3 py-2 text-left last:border-0 hover:bg-secondary"
                        >
                            <span className="grid h-7 w-7 shrink-0 place-items-center border border-border font-serif text-[12px] text-foreground">
                                {customer.name?.charAt(0)}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-1.5">
                                    <span className="truncate text-[12px] text-foreground">
                                        {customer.name}
                                    </span>
                                    {customer.is_vip && (
                                        <span className="border border-primary/40 px-1 py-px text-[9px] uppercase tracking-[0.12em] text-primary">
                                            VIP
                                        </span>
                                    )}
                                </span>
                                {customer.phone && (
                                    <span className="mt-0.5 flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
                                        <Phone size={9} strokeWidth={1.8} />
                                        {customer.phone}
                                    </span>
                                )}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            <QuickCustomerModal
                isOpen={isVipModalOpen}
                onClose={() => setIsVipModalOpen(false)}
                onSuccess={(newCustomer) => {
                    attachCustomer(newCustomer);
                    setQuery('');
                }}
            />
        </div>
    );
};

export default InlineCustomerSearch;
