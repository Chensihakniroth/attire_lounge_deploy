import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Mail, Instagram, Facebook, Send } from 'lucide-react';
import HouseSelect from '../common/HouseSelect';
import HouseDatePicker from '../common/HouseDatePicker';
import HouseTimeSelect, { formatTime } from '../common/HouseTimeSelect';
import { useFavorites } from '../../context/FavoritesContext';
import API from '../../api';
import OptimizedImage from '../common/OptimizedImage.jsx';
import SEO from '../common/SEO';
import { useProducts } from '../../hooks/useProducts';
import { Product } from '../../types';

// framer-motion's prop types do not resolve under this TS config.
const MotionDiv = motion.div as any;
const MotionForm = motion.form as any;

const APPOINTMENT_TYPES = [
    { value: 'sartorial', label: 'Sartorial consultation' },
    { value: 'groom', label: 'Groom consultation' },
    { value: 'office', label: 'Office consultation' },
    { value: 'accessories', label: 'Accessories' },
];

const SHOP = {
    address: '10 E0, Street 03, Phnom Penh',
    maps: 'https://maps.app.goo.gl/vZbPnCNMmmiKcR9g7',
    phone: '(+855) 69 25 63 69',
    phoneHref: 'tel:+855****6369',
    email: 'attireloungekh@gmail.com',
    hours: ['Monday to Sunday', '10:00 AM to 7:00 PM'],
};

const labelClass = 'block text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85';

/** Fields are a line of type with a rule under it, matching the newsletter. */
const fieldClass =
    'w-full border-b border-[#0d3542]/20 bg-transparent py-3 text-[15px] font-light text-[#0d3542] placeholder:text-[#35505a]/85 transition-colors duration-300 focus:border-[#0d3542] focus:outline-none [color-scheme:light]';

const errorClass = 'mt-2 text-[11px] text-[#8c2f2f]';

/** 2026-12-05 reads as 5 December 2026 in the confirmation. */
const prettyDate = (iso: string) => {
    if (!iso) return '';
    const date = new Date(`${iso}T00:00:00`);
    return Number.isNaN(date.getTime())
        ? iso
        : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const ContactPage: React.FC = () => {
    const contentRef = useRef<HTMLDivElement>(null);
    const { favorites } = useFavorites();
    const hasFavorites = Array.isArray(favorites) && favorites.length > 0;
    // One request for the whole catalogue only matters if there is something to
    // match, so the query stays off until the visitor has favourites saved.
    const { data: productsData } = useProducts({ per_page: 1000, include_hidden: true }, hasFavorites);
    const allProducts = (productsData as any)?.data || [];

    const [selectedFavorites, setSelectedFavorites] = useState<(string | number)[]>([]);
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        service: 'sartorial',
        date: '',
        time: '11:00',
        message: '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitError, setSubmitError] = useState('');
    const [submitted, setSubmitted] = useState(false);

    const favoriteProducts: Product[] = allProducts.filter((product: Product) =>
        (favorites as any[]).some((fav) => String(fav) === String(product.slug) || String(fav) === String(product.id))
    );

    useEffect(() => {
        if (submitted && contentRef.current) {
            const y = contentRef.current.getBoundingClientRect().top + window.pageYOffset - 120;
            window.scrollTo({ top: y, behavior: 'smooth' });
        }
    }, [submitted]);

    const setField = (name: string, value: string) => setFormData((prev) => ({ ...prev, [name]: value }));

    const validate = () => {
        const next: Record<string, string> = {};
        if (!formData.name.trim()) next.name = 'Please tell us your name';
        if (!formData.phone.trim()) next.phone = 'A number we can reach you on';
        // optional, but if it is there it has to be an address
        if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.email.trim())) {
            next.email = 'That does not look like an email address';
        }
        if (!formData.date) next.date = 'Pick a day';
        if (!formData.message.trim()) next.message = 'Tell us what you need';
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!validate()) return;

        setIsSubmitting(true);
        setSubmitError('');
        try {
            const favoriteItems = selectedFavorites
                .map((favId) => {
                    const product = allProducts.find((p: Product) => p.id === favId);
                    return product ? { image: product.images?.[0] || null, name: product.name } : null;
                })
                .filter((item) => item && item.image);

            await API.bookAppointment({
                ...formData,
                email: formData.email.trim() || undefined,
                preferred_date: formData.date,
                preferred_time: formData.time,
                favorite_item_image_url: favoriteItems,
            });
            setSubmitted(true);
        } catch (error: any) {
            console.error(error);
            const message = error?.response?.data?.message;
            setSubmitError(
                message
                    ? String(message)
                    : `That did not go through. Try again, or call the shop on ${SHOP.phone}.`
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="bg-[#faf8f3] text-[#0d3542]">
            <SEO
                title="Book an appointment | Attire Lounge"
                description="Book a styling appointment at Attire Lounge, 10 E0 Street 03, Phnom Penh. Open Monday to Sunday, 10:00 AM to 7:00 PM."
            />

            <div className="mx-auto max-w-[1400px] px-6 pb-24 pt-9 md:px-10 md:pb-32 md:pt-[132px]">
                <header className="max-w-[46rem]">
                    <h1 className="font-serif text-[clamp(30px,4vw,52px)] leading-[1.1] tracking-[-0.01em] text-[#0d3542]">
                        Book an appointment
                    </h1>
                    <p className="mt-4 max-w-[54ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                        An hour with a stylist, in the shop or over the phone. Tell us the occasion and when suits you,
                        and we will confirm by phone. Nothing is charged for the consultation.
                    </p>
                </header>

                <div ref={contentRef} className="mt-12 grid grid-cols-1 gap-14 lg:mt-16 lg:grid-cols-12 lg:gap-16">
                    {/* The shop */}
                    <div className="lg:col-span-4 order-2">
                        <section>
                            <h2 className={labelClass}>The shop</h2>
                            <dl className="mt-5 border-t border-[#0d3542]/12">
                                <ShopRow label="Visit">
                                    <a href={SHOP.maps} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-[#8b6b4d]">
                                        {SHOP.address}
                                    </a>
                                </ShopRow>
                                <ShopRow label="Call">
                                    <a href={SHOP.phoneHref} className="transition-colors hover:text-[#8b6b4d]">
                                        {SHOP.phone}
                                    </a>
                                </ShopRow>
                                <ShopRow label="Write">
                                    <a
                                        href={`mailto:${SHOP.email}`}
                                        className="group inline-flex items-start gap-2 transition-colors hover:text-[#8b6b4d]"
                                    >
                                        <Mail
                                            size={14}
                                            aria-hidden="true"
                                            className="mt-[3px] shrink-0 text-[#8b6b4d] transition-colors group-hover:text-[#0d3542]"
                                        />
                                        <span className="break-all">{SHOP.email}</span>
                                    </a>
                                </ShopRow>
                                <ShopRow label="Hours">
                                    <span className="block">{SHOP.hours[0]}</span>
                                    <span className="block">{SHOP.hours[1]}</span>
                                </ShopRow>
                                <ShopRow label="Follow">
                                    <div className="grid gap-2">
                                        {[
                                            { label: 'Instagram', href: 'https://instagram.com/attireloungeofficial', icon: Instagram },
                                            { label: 'Facebook', href: 'https://facebook.com/attireloungeofficial', icon: Facebook },
                                            { label: 'Telegram', href: 'https://t.me/attireloungeofficial', icon: Send },
                                        ].map((social) => {
                                            const Icon = social.icon;
                                            return (
                                                <a
                                                    key={social.label}
                                                    href={social.href}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="group inline-flex w-fit items-center gap-2 transition-colors hover:text-[#8b6b4d]"
                                                >
                                                    <Icon
                                                        size={14}
                                                        aria-hidden="true"
                                                        className="shrink-0 text-[#8b6b4d] transition-colors group-hover:text-[#0d3542]"
                                                    />
                                                    <span>{social.label}</span>
                                                </a>
                                            );
                                        })}
                                    </div>
                                </ShopRow>
                            </dl>
                        </section>
                    </div>

                    {/* The form */}
                    <div className="lg:col-span-8 order-1">
                        <AnimatePresence mode="wait">
                            {submitted ? (
                                <MotionDiv
                                    key="done"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="border-t border-[#0d3542]/12 pt-8"
                                >
                                    <h2 className="font-serif text-[clamp(22px,2.4vw,30px)] leading-[1.2] text-[#0d3542]">
                                        Request received
                                    </h2>
                                    <p className="mt-4 max-w-[52ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                                        {formData.name.trim() ? `Thank you, ${formData.name.trim()}. ` : 'Thank you. '}
                                        We have your {APPOINTMENT_TYPES.find((t) => t.value === formData.service)?.label.toLowerCase()} on{' '}
                                        {prettyDate(formData.date)}
                                        {formData.time ? `, at ${formatTime(formData.time)}` : ''}. Someone from the shop will call{' '}
                                        {formData.phone ? formData.phone : 'you'} to confirm.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSubmitted(false);
                                            setFormData({ name: '', phone: '', email: '', service: 'sartorial', date: '', time: '11:00', message: '' });
                                            setSelectedFavorites([]);
                                        }}
                                        className="mt-8 border border-[#0d3542]/80 px-[24px] py-[13px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px"
                                    >
                                        Send another request
                                    </button>
                                </MotionDiv>
                            ) : (
                                <MotionForm
                                    key="form"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onSubmit={handleSubmit}
                                    noValidate
                                    className="border-t border-[#0d3542]/12 pt-8"
                                >
                                    <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#8b6b4d]">Book your session</p>

                                    <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-8 md:grid-cols-2">
                                        <Field id="name" label="Name" error={errors.name}>
                                            <input
                                                id="name"
                                                name="name"
                                                autoComplete="name"
                                                value={formData.name}
                                                onChange={(e) => setField('name', e.target.value)}
                                                aria-invalid={Boolean(errors.name)}
                                                placeholder="Your name"
                                                className={fieldClass}
                                            />
                                        </Field>

                                        <Field id="phone" label="Phone" error={errors.phone}>
                                            <input
                                                id="phone"
                                                name="phone"
                                                type="tel"
                                                autoComplete="tel"
                                                value={formData.phone}
                                                onChange={(e) => setField('phone', e.target.value)}
                                                aria-invalid={Boolean(errors.phone)}
                                                placeholder="+855 ..."
                                                className={fieldClass}
                                            />
                                        </Field>

                                        <Field id="service" label="Service">
                                            <HouseSelect
                                                id="service"
                                                ariaLabel="Service"
                                                options={APPOINTMENT_TYPES}
                                                value={formData.service}
                                                onChange={(next: string) => setField('service', next)}
                                            />
                                        </Field>

                                        <Field id="email" label="Email (optional)" error={errors.email}>
                                            <input
                                                id="email"
                                                name="email"
                                                type="email"
                                                inputMode="email"
                                                autoComplete="email"
                                                value={formData.email}
                                                onChange={(e) => setField('email', e.target.value)}
                                                aria-invalid={Boolean(errors.email)}
                                                placeholder="you@example.com"
                                                className={fieldClass}
                                            />
                                        </Field>

                                        <div className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 md:col-span-2">
                                            <Field id="date" label="Date" error={errors.date}>
                                                <HouseDatePicker
                                                    id="date"
                                                    ariaLabel="Date"
                                                    value={formData.date}
                                                    onChange={(next: string) => setField('date', next)}
                                                />
                                            </Field>
                                            <Field id="time" label="Time">
                                                <HouseTimeSelect
                                                    id="time"
                                                    ariaLabel="Time"
                                                    value={formData.time}
                                                    onChange={(next: string) => setField('time', next)}
                                                />
                                            </Field>
                                        </div>
                                    </div>

                                    {favoriteProducts.length > 0 ? (
                                        <fieldset className="mt-10">
                                            <legend className={labelClass}>Pieces you have in mind</legend>
                                            <div className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-5">
                                                {favoriteProducts.map((product) => {
                                                    const selected = selectedFavorites.includes(product.id);
                                                    return (
                                                        <button
                                                            key={product.id}
                                                            type="button"
                                                            aria-pressed={selected}
                                                            onClick={() =>
                                                                setSelectedFavorites((prev) =>
                                                                    prev.includes(product.id)
                                                                        ? prev.filter((id) => id !== product.id)
                                                                        : [...prev, product.id]
                                                                )
                                                            }
                                                            className="group text-left"
                                                        >
                                                            <span
                                                                className={`relative block aspect-[3/4] overflow-hidden bg-[#efece5] transition-all duration-200 ${
                                                                    selected ? 'ring-1 ring-[#0d3542] ring-offset-2 ring-offset-[#faf8f3]' : ''
                                                                }`}
                                                            >
                                                                <OptimizedImage
                                                                    src={product.images?.[0] || ''}
                                                                    alt={product.name}
                                                                    containerClassName="h-full w-full"
                                                                    className="h-full w-full object-cover"
                                                                />
                                                                {selected ? (
                                                                    <span className="absolute right-1.5 top-1.5 bg-[#0d3542] p-1 text-[#faf8f3]">
                                                                        <Check size={10} strokeWidth={3} />
                                                                    </span>
                                                                ) : null}
                                                            </span>
                                                            <span className="mt-2 block text-[11px] font-light leading-[1.4] text-[#35505a]/85">
                                                                {product.name}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </fieldset>
                                    ) : null}

                                    <div className="mt-10">
                                        <Field id="message" label="Notes" error={errors.message}>
                                            <textarea
                                                id="message"
                                                name="message"
                                                rows={4}
                                                value={formData.message}
                                                onChange={(e) => setField('message', e.target.value)}
                                                aria-invalid={Boolean(errors.message)}
                                                placeholder="The occasion, the date, anything you already own that should work with it."
                                                className={`${fieldClass} resize-none border border-[#0d3542]/15 px-4 py-3 leading-[1.7]`}
                                            />
                                        </Field>
                                    </div>

                                    {submitError ? (
                                        <p className="mt-8 border-l-2 border-[#8c2f2f] pl-4 text-[13px] leading-[1.6] text-[#8c2f2f]" role="alert">
                                            {submitError}
                                        </p>
                                    ) : null}

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="mt-10 border border-[#0d3542]/80 px-[26px] py-[13px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px disabled:opacity-40"
                                    >
                                        {isSubmitting ? 'Sending' : 'Send request'}
                                    </button>
                                </MotionForm>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ShopRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div className="flex gap-6 border-b border-[#0d3542]/12 py-3.5">
        <dt className="w-[68px] shrink-0 pt-[1px] text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/85">{label}</dt>
        <dd className="text-[14px] font-light leading-[1.6] text-[#0d3542]">{children}</dd>
    </div>
);

const Field: React.FC<{ id: string; label: string; error?: string; children: React.ReactNode }> = ({ id, label, error, children }) => (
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

export default ContactPage;