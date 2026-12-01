// resources/js/components/pages/CustomizeGiftPage.jsx - the gift set, in the house's hand
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ArrowRight, ArrowLeft, Loader } from 'lucide-react';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import api from '../../api';
import giftOptionsFallback from '../../data/giftOptions';
import SEO from '../common/SEO';

const STEPS = ['Selection', 'Details', 'Review'];

const labelClass = 'text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85';
const errorClass = 'mt-2 text-[11px] text-[#8c2f2f]';
const fieldClass =
    'w-full border-b border-[#0d3542]/20 bg-transparent py-3 text-[15px] font-light text-[#0d3542] placeholder:text-[#35505a]/85 transition-colors duration-300 focus:border-[#0d3542] focus:outline-none';
const primaryButton =
    'inline-flex w-full items-center justify-between gap-4 border border-[#0d3542]/80 px-[24px] py-[13px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#0d3542]';

const money = (value) => `$${Number(value || 0).toFixed(2)}`;

const Steps = ({ current }) => (
    <nav aria-label="Progress" className="mt-10 border-t border-[#0d3542]/12 pt-5">
        <ol className="flex flex-wrap gap-x-10 gap-y-2">
            {STEPS.map((step, index) => {
                const number = index + 1;
                const state = current === number ? 'current' : current > number ? 'done' : 'todo';
                return (
                    <li key={step} aria-current={state === 'current' ? 'step' : undefined}>
                        <span
                            className={`text-[10.5px] uppercase tracking-[0.18em] ${
                                state === 'current'
                                    ? 'text-[#0d3542]'
                                    : state === 'done'
                                      ? 'text-[#8b6b4d]'
                                      : 'text-[#35505a]/50'
                            }`}
                        >
                            {step}
                        </span>
                    </li>
                );
            })}
        </ol>
    </nav>
);

const PieceTile = ({ item, isSelected, onSelect, isOutOfStock }) => (
    <button
        type="button"
        onClick={isOutOfStock ? undefined : onSelect}
        disabled={isOutOfStock}
        aria-pressed={isSelected}
        className={`group block w-full text-left ${isOutOfStock ? 'cursor-not-allowed' : ''}`}
    >
        <div className={`relative aspect-[3/4] overflow-hidden bg-[#efece5] ${isOutOfStock ? 'opacity-40' : ''}`}>
            <img
                src={item.image}
                alt={item.name}
                loading="lazy"
                className={`h-full w-full object-cover transition-transform duration-700 ${
                    isSelected ? 'scale-[1.03]' : 'group-hover:scale-[1.03]'
                }`}
            />
            {isSelected ? (
                <span className="absolute left-3 top-3 flex h-6 w-6 items-center justify-center bg-[#0d3542] text-[#faf8f3]">
                    <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                </span>
            ) : null}
        </div>
        <div
            className={`mt-3 flex items-baseline justify-between gap-3 border-t pt-2 transition-colors duration-300 ${
                isSelected ? 'border-[#0d3542]' : 'border-[#0d3542]/12'
            }`}
        >
            <span className={`text-[13px] leading-[1.4] ${isSelected ? 'text-[#0d3542]' : 'text-[#35505a]'}`}>
                {item.name}
            </span>
            <span className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-[#35505a]/70">
                {isOutOfStock ? 'Unavailable' : item.color || 'Signature'}
            </span>
        </div>
    </button>
);

const Field = ({ id, label, error, children }) => (
    <div>
        <label htmlFor={id} className={labelClass}>
            {label}
        </label>
        <div className="mt-2">{children}</div>
        {error ? (
            <p className={errorClass} role="alert">
                {error}
            </p>
        ) : null}
    </div>
);

const SummaryRow = ({ label, item }) => (
    <li className="flex items-center gap-4 border-b border-[#0d3542]/12 py-3">
        <div className="h-16 w-12 shrink-0 overflow-hidden bg-[#efece5]">
            {item ? <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" /> : null}
        </div>
        <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#35505a]/70">{label}</p>
            <p className={`truncate text-[13.5px] ${item ? 'text-[#0d3542]' : 'italic text-[#35505a]/60'}`}>
                {item ? item.name : 'Not chosen'}
            </p>
        </div>
        <span className="shrink-0 text-[12.5px] tabular-nums text-[#35505a]/85">{item ? money(item.price) : ''}</span>
    </li>
);

const CustomizeGiftPage = () => {
    const contentRef = useRef(null);
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        name: '', sender_age: '', email: '', phone: '',
        recipient_name: '', recipient_title: 'Mr', recipient_phone: '', recipient_email: '',
    });
    const [selectedTie, setSelectedTie] = useState(null);
    const [selectedPocketSquare, setSelectedPocketSquare] = useState(null);
    const [selectedBox, setSelectedBox] = useState(null);
    const [note, setNote] = useState('');
    const [submissionStatus, setSubmissionStatus] = useState({ state: 'idle' });
    const [formErrors, setFormErrors] = useState({});
    const [promoCode, setPromoCode] = useState('');
    const [appliedPromo, setAppliedPromo] = useState(null);
    const [promoStatus, setPromoStatus] = useState({ state: 'idle', message: '' });

    const { data: outOfStockItems = [] } = useQuery({
        queryKey: ['outOfStockItems'],
        queryFn: () => api.getOutOfStockItems(),
    });

    // Catalog is DB-backed so admins can add items without a redeploy.
    // Falls back to the legacy static list if the API is unreachable.
    const { data: liveGiftOptions } = useQuery({
        queryKey: ['giftItemsPublic'],
        queryFn: async () => {
            const { data } = await axios.get('/api/v1/gift-items');
            return {
                ties: data.ties || [],
                pocketSquares: data.pocket_squares || [],
                boxes: data.boxes || [],
            };
        },
        retry: 1,
        staleTime: 5 * 60 * 1000,
    });

    const giftOptions = liveGiftOptions || giftOptionsFallback;

    useEffect(() => {
        if (contentRef.current && step > 1) {
            const scrollToContent = () => {
                const element = document.getElementById('step-indicator-area') || contentRef.current;
                const yOffset = -60;
                const elementTop = element.getBoundingClientRect().top + window.scrollY;
                window.scrollTo({ top: elementTop + yOffset, behavior: 'smooth' });
            };
            scrollToContent();
            const timer = setTimeout(scrollToContent, 500);
            return () => clearTimeout(timer);
        }
    }, [step]);

    const availableBoxes = useMemo(() => {
        if (!selectedTie && !selectedPocketSquare) return [];
        if (selectedTie && !selectedPocketSquare) return giftOptions.boxes.filter((box) => box.id !== 'box-designer');
        return giftOptions.boxes;
    }, [selectedTie, selectedPocketSquare, giftOptions]);

    const basePrice = (selectedTie?.price || 0) + (selectedPocketSquare?.price || 0) + (selectedBox?.price || 0);

    const discountAmount = appliedPromo ? (basePrice * appliedPromo.discount_percentage) / 100 : 0;
    const totalPrice = basePrice - discountAmount;

    const handleApplyPromo = async () => {
        if (!promoCode.trim()) return;
        setPromoStatus({ state: 'loading', message: '' });
        try {
            const data = await api.validatePromoCode(promoCode);
            setAppliedPromo({ code: promoCode, discount_percentage: data.discount_percentage });
            setPromoStatus({ state: 'success', message: `${data.discount_percentage}% off, applied` });
        } catch (error) {
            setAppliedPromo(null);
            setPromoStatus({ state: 'error', message: error.response?.data?.message || 'Invalid or expired code' });
        }
    };

    const validateStep1 = () => {
        const errors = {};
        if (!formData.name.trim()) errors.name = 'Please tell us your name';
        if (!formData.phone.trim()) errors.phone = 'A number we can reach you on';
        if (!formData.recipient_name.trim()) errors.recipient_name = 'Who is receiving this?';
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleFinalize = async () => {
        setSubmissionStatus({ state: 'loading' });
        try {
            const preferences = `Tie: ${selectedTie.name}\nPocket Square: ${selectedPocketSquare.name}\nBox: ${selectedBox.name}\nNote: ${note}${appliedPromo ? `\nPromo: ${appliedPromo.code} (${appliedPromo.discount_percentage}% OFF)` : ''}`;
            const selectedItems = [
                { type: 'Tie', ...selectedTie },
                { type: 'Pocket Square', ...selectedPocketSquare },
                { type: 'Box', ...selectedBox },
            ];
            await api.submitGiftRequest({ ...formData, preferences, selected_items: selectedItems });
            setSubmissionStatus({ state: 'success' });
            setStep(4);
        } catch (e) {
            setSubmissionStatus({ state: 'error', message: 'Unable to send the request. Please try again.' });
        }
    };

    const resetForm = () => {
        setStep(1);
        setFormData({
            name: '', sender_age: '', email: '', phone: '',
            recipient_name: '', recipient_title: 'Mr', recipient_phone: '', recipient_email: '',
        });
        setSelectedTie(null);
        setSelectedPocketSquare(null);
        setSelectedBox(null);
        setNote('');
        setSubmissionStatus({ state: 'idle' });
        setFormErrors({});
        setPromoCode('');
        setAppliedPromo(null);
        setPromoStatus({ state: 'idle', message: '' });
    };

    const setField = (name, value) => setFormData((prev) => ({ ...prev, [name]: value }));

    const readyForDetails = Boolean(selectedTie && selectedPocketSquare && selectedBox);

    return (
        <div className="bg-[#faf8f3] text-[#0d3542]">
            <SEO
                title="The gift set | Attire Lounge"
                description="Choose a tie, a pocket square and the box they arrive in. Attire Lounge packs the set at the shop in Phnom Penh and calls to confirm."
            />

            <div className="mx-auto max-w-[1400px] px-6 pb-24 pt-9 md:px-10 md:pb-32 md:pt-[132px]">
                <header className="max-w-[46rem]">
                    <h1 className="font-serif text-[clamp(30px,4vw,52px)] leading-[1.1] tracking-[-0.01em] text-[#0d3542]">
                        The gift set
                    </h1>
                    <p className="mt-4 max-w-[54ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                        Three pieces chosen together: a tie, a pocket square and the box they arrive in. We pack it at
                        the shop and call to confirm. Nothing is charged until you agree.
                    </p>
                </header>

                <div id="step-indicator-area">{step < 4 ? <Steps current={step} /> : null}</div>

                <div ref={contentRef} className="mt-12 grid grid-cols-1 gap-14 lg:mt-14 lg:grid-cols-12 lg:gap-16">
                    <div className="lg:col-span-8" style={{ overflowAnchor: 'none' }}>
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={step}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Step 1: Selection */}
                                {step === 1 && (
                                    <div className="space-y-12">
                                        <section>
                                            <div className="flex items-baseline justify-between gap-4 border-b border-[#0d3542]/12 pb-3">
                                                <h2 className={labelClass}>Neckwear</h2>
                                                <span className="text-[10.5px] tabular-nums text-[#35505a]/60">
                                                    {giftOptions.ties.length} to choose from
                                                </span>
                                            </div>
                                            <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
                                                {giftOptions.ties.map((tie) => (
                                                    <PieceTile
                                                        key={tie.id}
                                                        item={tie}
                                                        isSelected={selectedTie?.id === tie.id}
                                                        onSelect={() => setSelectedTie(tie)}
                                                        isOutOfStock={outOfStockItems.includes(tie.id)}
                                                    />
                                                ))}
                                            </div>
                                        </section>

                                        <section>
                                            <div className="flex items-baseline justify-between gap-4 border-b border-[#0d3542]/12 pb-3">
                                                <h2 className={labelClass}>Pocket square</h2>
                                                <span className="text-[10.5px] tabular-nums text-[#35505a]/60">
                                                    {giftOptions.pocketSquares.length} to choose from
                                                </span>
                                            </div>
                                            <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
                                                {giftOptions.pocketSquares.map((square) => (
                                                    <PieceTile
                                                        key={square.id}
                                                        item={square}
                                                        isSelected={selectedPocketSquare?.id === square.id}
                                                        onSelect={() => setSelectedPocketSquare(square)}
                                                        isOutOfStock={outOfStockItems.includes(square.id)}
                                                    />
                                                ))}
                                            </div>
                                        </section>

                                        {availableBoxes.length > 0 && (
                                            <section>
                                                <div className="flex items-baseline justify-between gap-4 border-b border-[#0d3542]/12 pb-3">
                                                    <h2 className={labelClass}>The box</h2>
                                                    <span className="text-[10.5px] tabular-nums text-[#35505a]/60">
                                                        {availableBoxes.length} to choose from
                                                    </span>
                                                </div>
                                                <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3">
                                                    {availableBoxes.map((box) => (
                                                        <PieceTile
                                                            key={box.id}
                                                            item={box}
                                                            isSelected={selectedBox?.id === box.id}
                                                            onSelect={() => setSelectedBox(box)}
                                                            isOutOfStock={outOfStockItems.includes(box.id)}
                                                        />
                                                    ))}
                                                </div>
                                            </section>
                                        )}

                                        {availableBoxes.length === 0 && (
                                            <p className="border-t border-[#0d3542]/12 pt-6 text-[13.5px] font-light text-[#35505a]/85">
                                                Choose a tie or a pocket square and the boxes appear here.
                                            </p>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => setStep(2)}
                                            disabled={!readyForDetails}
                                            className={primaryButton}
                                        >
                                            <span>{readyForDetails ? 'Continue to details' : 'Choose all three pieces'}</span>
                                            <ArrowRight size={14} aria-hidden="true" />
                                        </button>
                                    </div>
                                )}

                                {/* Step 2: Details */}
                                {step === 2 && (
                                    <div className="space-y-12">
                                        <button
                                            type="button"
                                            onClick={() => setStep(1)}
                                            className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85 transition-colors hover:text-[#0d3542]"
                                        >
                                            <ArrowLeft size={12} aria-hidden="true" />
                                            Back to the pieces
                                        </button>

                                        <div className="grid grid-cols-1 gap-x-12 gap-y-12 border-t border-[#0d3542]/12 pt-8 md:grid-cols-2">
                                            <section>
                                                <h2 className={labelClass}>You</h2>
                                                <div className="mt-6 space-y-6">
                                                    <Field id="gift-name" label="Name" error={formErrors.name}>
                                                        <input
                                                            id="gift-name"
                                                            value={formData.name}
                                                            onChange={(e) => setField('name', e.target.value)}
                                                            placeholder="Your name"
                                                            autoComplete="name"
                                                            className={fieldClass}
                                                            aria-invalid={Boolean(formErrors.name)}
                                                        />
                                                    </Field>
                                                    <div className="grid grid-cols-2 gap-x-6">
                                                        <Field id="gift-phone" label="Phone" error={formErrors.phone}>
                                                            <input
                                                                id="gift-phone"
                                                                type="tel"
                                                                value={formData.phone}
                                                                onChange={(e) => setField('phone', e.target.value)}
                                                                placeholder="+855 ..."
                                                                autoComplete="tel"
                                                                className={fieldClass}
                                                                aria-invalid={Boolean(formErrors.phone)}
                                                            />
                                                        </Field>
                                                        <Field id="gift-age" label="Age (optional)">
                                                            <input
                                                                id="gift-age"
                                                                type="number"
                                                                inputMode="numeric"
                                                                value={formData.sender_age}
                                                                onChange={(e) => setField('sender_age', e.target.value)}
                                                                placeholder="For the card"
                                                                className={fieldClass}
                                                            />
                                                        </Field>
                                                    </div>
                                                </div>
                                            </section>

                                            <section>
                                                <h2 className={labelClass}>The recipient</h2>
                                                <div className="mt-6 space-y-6">
                                                    <Field
                                                        id="gift-recipient"
                                                        label="Their name"
                                                        error={formErrors.recipient_name}
                                                    >
                                                        <input
                                                            id="gift-recipient"
                                                            value={formData.recipient_name}
                                                            onChange={(e) => setField('recipient_name', e.target.value)}
                                                            placeholder="Their name"
                                                            className={fieldClass}
                                                            aria-invalid={Boolean(formErrors.recipient_name)}
                                                        />
                                                    </Field>
                                                    <div>
                                                        <p className={labelClass} id="gift-title-label">
                                                            Title
                                                        </p>
                                                        <div
                                                            role="group"
                                                            aria-labelledby="gift-title-label"
                                                            className="mt-2 flex gap-2"
                                                        >
                                                            {['Mr', 'Mrs', 'Ms'].map((title) => {
                                                                const active = formData.recipient_title === title;
                                                                return (
                                                                    <button
                                                                        key={title}
                                                                        type="button"
                                                                        aria-pressed={active}
                                                                        onClick={() => setField('recipient_title', title)}
                                                                        className={`border px-5 py-2 text-[10.5px] uppercase tracking-[0.16em] transition-colors duration-200 ${
                                                                            active
                                                                                ? 'border-[#0d3542] bg-[#0d3542] text-[#faf8f3]'
                                                                                : 'border-[#0d3542]/25 text-[#35505a]/85 hover:border-[#0d3542] hover:text-[#0d3542]'
                                                                        }`}
                                                                    >
                                                                        {title}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                </div>
                                            </section>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => validateStep1() && setStep(3)}
                                            className={primaryButton}
                                        >
                                            <span>Review the set</span>
                                            <ArrowRight size={14} aria-hidden="true" />
                                        </button>
                                    </div>
                                )}

                                {/* Step 3: Review */}
                                {step === 3 && (
                                    <div className="space-y-12">
                                        <button
                                            type="button"
                                            onClick={() => setStep(2)}
                                            className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85 transition-colors hover:text-[#0d3542]"
                                        >
                                            <ArrowLeft size={12} aria-hidden="true" />
                                            Back to details
                                        </button>

                                        <div className="grid grid-cols-1 gap-x-12 gap-y-10 border-t border-[#0d3542]/12 pt-8 md:grid-cols-2">
                                            <div>
                                                <h2 className={labelClass}>Who</h2>
                                                <dl className="mt-4 border-t border-[#0d3542]/12">
                                                    {[
                                                        ['From', formData.name],
                                                        ['For', `${formData.recipient_title}. ${formData.recipient_name}`],
                                                        ['Phone', formData.phone],
                                                    ].map(([label, value]) => (
                                                        <div
                                                            key={label}
                                                            className="flex items-baseline justify-between gap-4 border-b border-[#0d3542]/12 py-2.5"
                                                        >
                                                            <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#35505a]/70">
                                                                {label}
                                                            </dt>
                                                            <dd className="text-right text-[13.5px] text-[#0d3542]">{value}</dd>
                                                        </div>
                                                    ))}
                                                </dl>
                                            </div>
                                            <div>
                                                <h2 className={labelClass}>The pieces</h2>
                                                <dl className="mt-4 border-t border-[#0d3542]/12">
                                                    {[
                                                        ['Tie', selectedTie?.name],
                                                        ['Pocket square', selectedPocketSquare?.name],
                                                        ['Box', selectedBox?.name],
                                                    ].map(([label, value]) => (
                                                        <div
                                                            key={label}
                                                            className="flex items-baseline justify-between gap-4 border-b border-[#0d3542]/12 py-2.5"
                                                        >
                                                            <dt className="text-[10.5px] uppercase tracking-[0.14em] text-[#35505a]/70">
                                                                {label}
                                                            </dt>
                                                            <dd className="text-right text-[13.5px] text-[#0d3542]">{value}</dd>
                                                        </div>
                                                    ))}
                                                </dl>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
                                            <div>
                                                <label htmlFor="gift-promo" className={labelClass}>
                                                    Promo code
                                                </label>
                                                <div className="mt-2 flex items-end gap-3">
                                                    <input
                                                        id="gift-promo"
                                                        value={promoCode}
                                                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                                                        disabled={Boolean(appliedPromo) || promoStatus.state === 'loading'}
                                                        placeholder="Enter code"
                                                        className={`${fieldClass} flex-1 uppercase tracking-[0.12em]`}
                                                    />
                                                    {appliedPromo ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setAppliedPromo(null);
                                                                setPromoCode('');
                                                                setPromoStatus({ state: 'idle', message: '' });
                                                            }}
                                                            className="shrink-0 border border-[#0d3542]/25 px-4 py-[11px] text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/85 transition-colors hover:border-[#0d3542] hover:text-[#0d3542]"
                                                        >
                                                            Remove
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={handleApplyPromo}
                                                            disabled={!promoCode.trim() || promoStatus.state === 'loading'}
                                                            className="shrink-0 border border-[#0d3542]/25 px-4 py-[11px] text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/85 transition-colors hover:border-[#0d3542] hover:text-[#0d3542] disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            {promoStatus.state === 'loading' ? (
                                                                <Loader size={12} className="animate-spin" aria-hidden="true" />
                                                            ) : (
                                                                'Apply'
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                                {promoStatus.message ? (
                                                    <p
                                                        className={`mt-2 text-[11px] ${
                                                            promoStatus.state === 'success' ? 'text-[#8b6b4d]' : 'text-[#8c2f2f]'
                                                        }`}
                                                    >
                                                        {promoStatus.message}
                                                    </p>
                                                ) : null}
                                            </div>

                                            <div>
                                                <label htmlFor="gift-note" className={labelClass}>
                                                    A note for the card (optional)
                                                </label>
                                                <textarea
                                                    id="gift-note"
                                                    value={note}
                                                    onChange={(e) => setNote(e.target.value)}
                                                    placeholder="Written on the card that goes in the box."
                                                    rows={3}
                                                    className={`${fieldClass} mt-2 resize-none`}
                                                />
                                            </div>
                                        </div>

                                        {submissionStatus.state === 'error' ? (
                                            <p className={`${errorClass} border-t border-[#0d3542]/12 pt-4`} role="alert">
                                                {submissionStatus.message} Or call the shop on (+855) 69 25 63 69.
                                            </p>
                                        ) : null}

                                        <button
                                            type="button"
                                            onClick={handleFinalize}
                                            disabled={submissionStatus.state === 'loading'}
                                            className={primaryButton}
                                        >
                                            <span>{submissionStatus.state === 'loading' ? 'Sending' : 'Send the request'}</span>
                                            {submissionStatus.state === 'loading' ? (
                                                <Loader size={14} className="animate-spin" aria-hidden="true" />
                                            ) : (
                                                <ArrowRight size={14} aria-hidden="true" />
                                            )}
                                        </button>

                                        <p className="text-[12px] font-light leading-[1.7] text-[#35505a]/70">
                                            Sending a request does not charge you. We confirm the pieces and the price by
                                            phone before anything is packed.
                                        </p>
                                    </div>
                                )}

                                {/* Step 4: Sent */}
                                {step === 4 && (
                                    <div className="border-t border-[#0d3542]/12 pt-8">
                                        <h2 className="font-serif text-[clamp(22px,2.4vw,30px)] leading-[1.2] text-[#0d3542]">
                                            Request received
                                        </h2>
                                        <p className="mt-4 max-w-[52ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                                            Thank you, {formData.name}. Your set is the {selectedTie?.name?.toLowerCase()},
                                            the {selectedPocketSquare?.name?.toLowerCase()} and the{' '}
                                            {selectedBox?.name?.toLowerCase()}. Someone from the shop will call{' '}
                                            {formData.phone} to confirm before it is packed.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={resetForm}
                                            className="mt-8 border border-[#0d3542]/80 px-[24px] py-[13px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px"
                                        >
                                            Start another set
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Summary */}
                    <aside className="lg:col-span-4">
                        <div className="lg:sticky lg:top-32">
                            <h2 className={labelClass}>Your selection</h2>
                            <ul className="mt-5 border-t border-[#0d3542]/12">
                                <SummaryRow label="Tie" item={selectedTie} />
                                <SummaryRow label="Pocket square" item={selectedPocketSquare} />
                                <SummaryRow label="Box" item={selectedBox} />
                            </ul>

                            <div className="flex items-baseline justify-between gap-4 py-4">
                                <span className={labelClass}>Total</span>
                                <span className="font-serif text-[22px] leading-none text-[#0d3542]">
                                    {money(totalPrice)}
                                </span>
                            </div>

                            {appliedPromo ? (
                                <p className="text-[11px] text-[#8b6b4d]">
                                    {appliedPromo.code} takes {appliedPromo.discount_percentage}% off{' '}
                                    <span className="text-[#35505a]/70 line-through">{money(basePrice)}</span>
                                </p>
                            ) : (
                                <p className="text-[11px] leading-[1.7] text-[#35505a]/70">
                                    Confirmed by phone before anything is packed.
                                </p>
                            )}
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default CustomizeGiftPage;