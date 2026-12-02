import React, { useState, useCallback, useMemo, memo } from 'react';
import {
    User,
    Mail,
    Phone,
    Calendar,
    Clock,
    MessageSquare,
    Check,
    X,
    Trash2,
    Plus,
    Filter,
    History,
    Loader2,
    ChevronRight,
    ChevronDown,
    Sparkles,
    Copy,
} from 'lucide-react';
import { LumaSpin } from '@/components/ui/luma-spin';
import { useAdmin } from './AdminContext';
import OptimizedImage from '../../common/OptimizedImage.jsx';
import ModernModal from '../../common/ModernModal';
import { formatTime } from '@/helpers/format';
import DatePicker from '@/components/ui/DatePicker';
import { TimePicker } from '@/components/ui/time-picker';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { format, parse } from 'date-fns';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-dialog';

/* ------------------------------------------------------------------ */
/* Status Config */
/* ------------------------------------------------------------------ */
const STATUS_DATA = {
    pending: {
        label: 'Active',
        dot: 'bg-muted-foreground',
        badge: 'border-border text-foreground',
        bar: 'bg-muted-foreground',
        accent: 'border-l-border',
        tone: 'bg-secondary text-foreground',
    },
    done: {
        label: 'Closed',
        dot: 'bg-primary',
        badge: 'border-border text-foreground',
        bar: 'bg-primary',
        accent: 'border-l-primary',
        tone: 'bg-secondary text-foreground',
    },
    cancelled: {
        label: 'Void',
        dot: 'bg-destructive',
        badge: 'border-border text-destructive',
        bar: 'bg-destructive',
        accent: 'border-l-destructive',
        tone: 'bg-secondary text-destructive',
    },
};

/* ------------------------------------------------------------------ */
/* Helpers */
/* ------------------------------------------------------------------ */
const SERVICE_LABELS = {
    consultation: 'Consultation',
    fitting: 'Fitting Session',
    pickup: 'Order Pickup',
};

const serviceLabel = (service) => {
    if (!service) return 'Appointment';
    if (SERVICE_LABELS[service]) return SERVICE_LABELS[service];
    return String(service)
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
};

const activeTabLabel = (tab) => {
    const labels = { pending: 'active', done: 'closed', cancelled: 'void' };
    return labels[tab] || tab;
};

/** Returns "Today" / "Tomorrow" / "Yesterday" when the date lands on those days. */
const relativeDayLabel = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return null;
    const startOf = (x) =>
        new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((startOf(d) - startOf(new Date())) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff === -1) return 'Yesterday';
    return null;
};

const formatApptDate = (
    dateStr,
    opts = { month: 'short', day: 'numeric', year: 'numeric' }
) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-US', opts);
};

/** Normalises the reference-image payload which arrives as a JSON string or array. */
const parseImageUrls = (raw) => {
    try {
        if (typeof raw === 'string') {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        }
        if (Array.isArray(raw)) return raw;
    } catch {
        /* ignore malformed payloads */
    }
    return [];
};

/* ------------------------------------------------------------------ */
/* Tab Button */
/* ------------------------------------------------------------------ */
const TabButton = memo(({ active, label, count, onClick, dot }) => (
    <button
        onClick={onClick}
        className={`relative flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2.5 transition-colors duration-150 ${
            active
                ? 'bg-primary text-primary-foreground '
                : 'text-muted-foreground hover:bg-secondary'
        }`}
    >
        {dot && (
            <span
                className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-primary-foreground/60 ' : dot}`}
            />
        )}
        <span className="text-[10px] font-medium uppercase tracking-[0.16em]">
            {label}
        </span>
        {count > 0 && (
            <span
                className={`px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${
                    active ? 'bg-primary-foreground/20 ' : 'bg-secondary '
                }`}
            >
                {count}
            </span>
        )}
    </button>
));

/* ------------------------------------------------------------------ */
/* Stat Card (summary strip) */
/* ------------------------------------------------------------------ */
const StatCard = memo(({ label, value, active, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        disabled={!onClick}
        className={`text-left px-4 py-3.5 transition-colors duration-150 ${
            active ? 'bg-secondary' : 'bg-card'
        } ${onClick ? 'hover:bg-secondary/60' : 'cursor-default'}`}
    >
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            {label}
        </p>
        <p className="mt-1.5 text-[18px] leading-none tabular-nums text-foreground">
            {value}
        </p>
    </button>
));

/* ------------------------------------------------------------------ */
/* Copy Button */
/* ------------------------------------------------------------------ */
const CopyButton = memo(({ text, label = 'Copy' }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            /* clipboard unavailable (insecure context) - fail silently */
        }
    }, [text]);

    return (
        <button
            type="button"
            onClick={handleCopy}
            title="Copy notes"
            className={`flex items-center gap-1 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.16em] transition-colors ${
                copied
                    ? 'text-primary '
                    : 'text-muted-foreground hover:text-primary hover:bg-secondary '
            }`}
        >
            {copied ? <Check size={11} /> : <Copy size={11} />}
            <span>{copied ? 'Copied' : label}</span>
        </button>
    );
});

/* ------------------------------------------------------------------ */
/* Notes / Description block - always legible, expandable */
/* ------------------------------------------------------------------ */
const NotesBlock = memo(
    ({
        text,
        accent = 'border-l-border',
        label = 'Request Notes',
        clamp = true,
    }) => {
        const [expanded, setExpanded] = useState(false);
        const value = (text || '').trim();

        if (!value) {
            return (
                <div className="mb-5 border border-dashed border-border px-3.5 py-3 flex items-center gap-2">
                    <MessageSquare
                        size={13}
                        className="text-muted-foreground/40 shrink-0"
                    />
                    <span className="text-[11px] font-medium text-muted-foreground/60">
                        No notes provided
                    </span>
                </div>
            );
        }

        const isLong = clamp && value.length > 160;

        return (
            <div
                className={`mb-5 border border-border border-l-2 ${accent} bg-card/[0.025] overflow-hidden`}
            >
                <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5">
                    <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        <MessageSquare size={11} className="opacity-80" />
                        {label}
                    </span>
                    <CopyButton text={value} />
                </div>
                {/* Padding lives on the wrapper, NOT on the clamped <p>: padding on a
 line-clamped element makes Chromium bleed a sliced 4th line. */}
                <div className="px-3.5 pt-1 pb-3">
                    <p
                        className={`text-[13px] leading-relaxed whitespace-pre-wrap break-words text-foreground ${
                            isLong && !expanded ? 'line-clamp-3' : ''
                        }`}
                    >
                        {value}
                    </p>
                </div>
                {isLong && (
                    <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        className="w-full flex items-center justify-center gap-1 py-1.5 border-t border-border text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground hover:text-primary hover:bg-secondary transition-colors"
                    >
                        <ChevronDown
                            size={11}
                            className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                        />
                        {expanded ? 'Show less' : 'Show full notes'}
                    </button>
                )}
            </div>
        );
    }
);

/* ------------------------------------------------------------------ */
/* Empty State */
/* ------------------------------------------------------------------ */
const EmptyState = memo(({ tab, onCreate }) => (
    <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 bg-secondary flex items-center justify-center mb-4">
            <Filter size={24} className="text-muted-foreground/40" />
        </div>
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            No {activeTabLabel(tab)} appointments
        </p>
        <p className="text-[11px] text-muted-foreground/60 mt-2 max-w-[280px] leading-relaxed">
            {tab === 'pending'
                ? 'New booking requests will appear here as soon as a customer submits one.'
                : `Nothing in the ${activeTabLabel(tab)} archive yet.`}
        </p>
        {onCreate && tab === 'pending' && (
            <button
                onClick={onCreate}
                className="mt-5 flex items-center gap-2 h-9 px-4 bg-primary text-primary-foreground text-[10px] font-medium uppercase tracking-[0.16em] hover:opacity-90 active:scale-[0.97] transition-colors duration-150"
            >
                <Plus size={14} />
                New Appointment
            </button>
        )}
    </div>
));

/* ------------------------------------------------------------------ */
/* Info Cell */
/* ------------------------------------------------------------------ */
const InfoCell = memo(({ icon, label, value, truncate, href }) => (
    <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-6 h-6 bg-secondary flex items-center justify-center shrink-0 text-muted-foreground/60 mt-0.5">
            {icon}
        </div>
        <div className="min-w-0 flex-1">
            <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-[0.16em] block leading-none mb-1">
                {label}
            </span>
            {value ? (
                href ? (
                    <a
                        href={href}
                        title={typeof value === 'string' ? value : undefined}
                        className={`text-[12px] font-semibold text-foreground leading-tight block hover:text-primary transition-colors ${truncate ? 'truncate' : ''}`}
                    >
                        {value}
                    </a>
                ) : (
                    <span
                        className={`text-[12px] font-semibold text-foreground leading-tight block ${truncate ? 'truncate' : ''}`}
                        title={typeof value === 'string' ? value : undefined}
                    >
                        {value}
                    </span>
                )
            ) : (
                <span className="text-[12px] text-muted-foreground/30">-</span>
            )}
        </div>
    </div>
));

/* ------------------------------------------------------------------ */
/* Appointment Card (Pending - large card view) */
/* ------------------------------------------------------------------ */
const AppointmentCard = memo(({ appointment, onUpdateStatus, closingId }) => {
    const status = STATUS_DATA[appointment.status] || STATUS_DATA.pending;
    const isClosing = closingId === appointment.id;
    const relDay = relativeDayLabel(appointment.date);

    return (
        <div className="group bg-card border border-border overflow-hidden hover:border-primary/20 hover:shadow-[0_10px_30px_-12px_rgba(0,0,0,0.15)] transition-colors duration-150 duration-300 flex flex-col">
            {/* Top accent bar */}
            <div className={`h-1.5 w-full ${status.bar}`} />

            <div className="p-5 sm:p-6 flex flex-col flex-1">
                {/* Header */}
                <div className="flex items-start gap-3 mb-5">
                    <div className="w-11 h-11 bg-secondary flex items-center justify-center shrink-0 border border-border ">
                        <User size={18} className="text-muted-foreground/60" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-base font-bold text-foreground truncate leading-tight">
                            {appointment.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground bg-secondary px-2 py-0.5">
                                {serviceLabel(appointment.service)}
                            </span>
                            <span className="text-[10px] text-muted-foreground/60 font-mono">
                                #{appointment.id}
                            </span>
                        </div>
                    </div>
                    <span
                        className={`shrink-0 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] border flex items-center gap-1.5 ${status.badge}`}
                    >
                        <span
                            className={`w-1.5 h-1.5 rounded-full ${status.dot}`}
                        />
                        {status.label}
                    </span>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 mb-5">
                    <InfoCell
                        icon={<Calendar size={12} />}
                        label={relDay ? `Date · ${relDay}` : 'Date'}
                        value={formatApptDate(appointment.date)}
                    />
                    <InfoCell
                        icon={<Clock size={12} />}
                        label="Time"
                        value={formatTime(appointment.time)}
                    />
                    <InfoCell
                        icon={<Phone size={12} />}
                        label="Phone"
                        value={appointment.phone}
                        href={
                            appointment.phone
                                ? `tel:${appointment.phone}`
                                : null
                        }
                    />
                    <InfoCell
                        icon={<Mail size={12} />}
                        label="Email"
                        value={appointment.email}
                        href={
                            appointment.email
                                ? `mailto:${appointment.email}`
                                : null
                        }
                        truncate
                    />
                </div>

                {/* Notes / description */}
                <NotesBlock text={appointment.message} accent={status.accent} />

                {/* Reference images */}
                {appointment.favorite_item_image_url?.length > 0 && (
                    <div className="mb-5">
                        <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-[0.16em] mb-2 block">
                            Reference (
                            {appointment.favorite_item_image_url.length})
                        </span>
                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                            {appointment.favorite_item_image_url.map(
                                (item, idx) => {
                                    const imageUrl =
                                        typeof item === 'object'
                                            ? item.image
                                            : item;
                                    return (
                                        <div
                                            key={idx}
                                            className="shrink-0 w-12 h-12 border border-border overflow-hidden"
                                        >
                                            <OptimizedImage
                                                src={imageUrl}
                                                alt={`Ref ${idx}`}
                                                containerClassName="w-full h-full"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    );
                                }
                            )}
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 pt-4 mt-auto border-t border-border ">
                    <button
                        onClick={() =>
                            onUpdateStatus(appointment.id, 'cancelled')
                        }
                        className="flex-1 px-3 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground hover:text-destructive hover:bg-secondary transition-colors duration-150 flex items-center justify-center gap-2"
                    >
                        <X size={12} />
                        <span>Void</span>
                    </button>
                    <button
                        onClick={() => onUpdateStatus(appointment.id, 'done')}
                        disabled={isClosing}
                        className="flex-1 px-3 py-2.5 bg-primary text-primary-foreground text-[10px] font-medium uppercase tracking-[0.16em] hover:opacity-90 active:scale-[0.98] transition-colors duration-150 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {isClosing ? (
                            <>
                                <Loader2 className="animate-spin" size={12} />{' '}
                                <span className="hidden sm:inline">
                                    Closing...
                                </span>
                            </>
                        ) : (
                            <>
                                <Check size={12} />{' '}
                                <span className="hidden sm:inline">Close</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
});

/* ------------------------------------------------------------------ */
/* History / Void Row (compact list view, expandable to read notes) */
/* ------------------------------------------------------------------ */
const AppointmentHistoryRow = memo(({ appointment }) => {
    const [open, setOpen] = useState(false);
    const status = STATUS_DATA[appointment.status] || STATUS_DATA.pending;
    const relDay = relativeDayLabel(appointment.date);

    return (
        <div className="border-b border-border last:border-b-0">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="w-full group flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 hover:bg-secondary transition-colors text-left"
            >
                {/* Avatar */}
                <div className="w-9 h-9 bg-secondary flex items-center justify-center shrink-0 border border-border ">
                    <User size={14} className="text-muted-foreground/60" />
                </div>

                {/* Name + Service + date + notes preview */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <h4 className="text-[13px] font-bold text-foreground truncate">
                            {appointment.name}
                        </h4>
                        <span className="hidden sm:inline text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground bg-secondary px-1.5 py-0.5 shrink-0">
                            {serviceLabel(appointment.service)}
                        </span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground/70 mt-0.5">
                        <span className="flex items-center gap-1">
                            <Calendar size={10} className="opacity-50" />
                            {formatApptDate(appointment.date, {
                                month: 'short',
                                day: 'numeric',
                            })}
                            {relDay && (
                                <span className="text-primary font-bold">
                                    · {relDay}
                                </span>
                            )}
                        </span>
                        <span className="flex items-center gap-1">
                            <Clock size={10} className="opacity-50" />
                            {formatTime(appointment.time)}
                        </span>
                    </div>
                    {/* Description preview - surfaced in the archive list too */}
                    <div className="flex items-center gap-1.5 mt-1 min-w-0">
                        <MessageSquare
                            size={10}
                            className="shrink-0 text-muted-foreground/50"
                        />
                        <p
                            className="text-[11px] text-muted-foreground truncate"
                            title={appointment.message || ''}
                        >
                            {appointment.message ? (
                                appointment.message
                            ) : (
                                <span className="italic opacity-60">
                                    No notes
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                {/* Contact (desktop) */}
                <div className="hidden md:block text-right min-w-[120px]">
                    {appointment.phone && (
                        <p className="text-[10px] text-muted-foreground font-medium">
                            {appointment.phone}
                        </p>
                    )}
                    {appointment.email && (
                        <p className="text-[10px] text-muted-foreground/60 truncate max-w-[140px]">
                            {appointment.email}
                        </p>
                    )}
                </div>

                {/* Status badge */}
                <div
                    className={`px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] border shrink-0 ${status.badge}`}
                >
                    {status.label}
                </div>

                {/* Expand chevron */}
                <ChevronRight
                    size={14}
                    className={`shrink-0 text-muted-foreground/40 transition-transform duration-200 ${open ? 'rotate-90' : 'group-hover:text-muted-foreground'}`}
                />
            </button>

            {/* Expanded detail */}
            <>
                {open && (
                    <div className="overflow-hidden bg-card/[0.015] ">
                        <div className="px-4 sm:px-5 py-4 pl-[3.75rem] sm:pl-[4.25rem]">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 mb-4">
                                <InfoCell
                                    icon={<Calendar size={12} />}
                                    label="Date"
                                    value={formatApptDate(appointment.date)}
                                />
                                <InfoCell
                                    icon={<Clock size={12} />}
                                    label="Time"
                                    value={formatTime(appointment.time)}
                                />
                                <InfoCell
                                    icon={<Phone size={12} />}
                                    label="Phone"
                                    value={appointment.phone}
                                    href={
                                        appointment.phone
                                            ? `tel:${appointment.phone}`
                                            : null
                                    }
                                />
                                <InfoCell
                                    icon={<Mail size={12} />}
                                    label="Email"
                                    value={appointment.email}
                                    href={
                                        appointment.email
                                            ? `mailto:${appointment.email}`
                                            : null
                                    }
                                    truncate
                                />
                            </div>
                            <NotesBlock
                                text={appointment.message}
                                accent={status.accent}
                                clamp={false}
                            />
                            {appointment.favorite_item_image_url?.length >
                                0 && (
                                <div>
                                    <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-[0.16em] mb-2 block">
                                        Reference (
                                        {
                                            appointment.favorite_item_image_url
                                                .length
                                        }
                                        )
                                    </span>
                                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                                        {appointment.favorite_item_image_url.map(
                                            (item, idx) => {
                                                const imageUrl =
                                                    typeof item === 'object'
                                                        ? item.image
                                                        : item;
                                                return (
                                                    <div
                                                        key={idx}
                                                        className="shrink-0 w-14 h-14 border border-border overflow-hidden"
                                                    >
                                                        <OptimizedImage
                                                            src={imageUrl}
                                                            alt={`Ref ${idx}`}
                                                            containerClassName="w-full h-full"
                                                            className="w-full h-full object-cover"
                                                        />
                                                    </div>
                                                );
                                            }
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </>
        </div>
    );
});

/* ------------------------------------------------------------------ */
/* Loading Skeleton */
/* ------------------------------------------------------------------ */
const LoadingState = () => (
    <div className="py-24 flex flex-col items-center justify-center gap-3">
        <LumaSpin size="lg" />
        <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-muted-foreground">
            Loading appointments...
        </p>
    </div>
);

/* ------------------------------------------------------------------ */
/* Input Field */
/* ------------------------------------------------------------------ */
const InputField = memo(({ label, type = 'text', icon, ...props }) => (
    <div className="flex flex-col gap-2">
        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.16em] flex items-center gap-1.5">
            {icon && <span className="opacity-60">{icon}</span>}
            {label}
        </label>
        <input
            type={type}
            {...props}
            className="h-11 px-3.5 bg-secondary text-[13px] font-medium text-foreground border border-border outline-none focus:border-primary/50 transition-colors placeholder:text-muted-foreground "
        />
    </div>
));

/* ------------------------------------------------------------------ */
/* Section Label (for modal) */
/* ------------------------------------------------------------------ */
const SectionLabel = memo(({ icon, label }) => (
    <div className="flex items-center gap-2">
        <div className="h-px flex-1 bg-card/[0.08] " />
        <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-muted-foreground flex items-center gap-1.5">
            {icon}
            {label}
        </span>
        <div className="h-px flex-1 bg-card/[0.08] " />
    </div>
));

/* ------------------------------------------------------------------ */
/* Main Component */
/* ------------------------------------------------------------------ */
const AppointmentManager = () => {
    const {
        appointments,
        appointmentsLoading,
        appointmentsPagination,
        updateAppointmentStatus,
        clearClosedAppointments,
        createAppointment,
    } = useAdmin();

    const [activeTab, setActiveTab] = useState('pending');
    const [visibleCount, setVisibleCount] = useState(12);
    const [isAdding, setIsAdding] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [closingId, setClosingId] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        service: 'consultation',
        date: new Date().toISOString().split('T')[0],
        time: new Date().toTimeString().slice(0, 5),
        message: '',
    });

    const { toast } = useToast();
    const { confirm } = useConfirm();

    const handleInputChange = useCallback((e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    }, []);

    const handleCreateAppointment = useCallback(
        async (e) => {
            e.preventDefault();
            setIsSubmitting(true);
            try {
                await createAppointment(formData);
                setIsAdding(false);
                setFormData({
                    name: '',
                    email: '',
                    phone: '',
                    service: 'consultation',
                    date: new Date().toISOString().split('T')[0],
                    time: new Date().toTimeString().slice(0, 5),
                    message: '',
                });
                toast.success('Appointment created');
            } catch (err) {
                toast.error(
                    err.response?.data?.message ||
                        'Failed to create appointment.'
                );
            } finally {
                setIsSubmitting(false);
            }
        },
        [formData, createAppointment, toast]
    );

    const handleUpdateStatus = useCallback(
        async (id, status) => {
            setClosingId(id);
            try {
                await updateAppointmentStatus(id, status);
                toast.success('Status updated');
            } catch {
                toast.error('Failed to update status.');
            } finally {
                setClosingId(null);
            }
        },
        [updateAppointmentStatus, toast]
    );

    const handleClearHistory = useCallback(async () => {
        const ok = await confirm({
            title: 'Clear closed & void records?',
            message:
                'This action is IRREVERSIBLE - all cleared appointment history will be permanently deleted.',
            confirmLabel: 'Clear history',
            cancelLabel: 'Keep records',
            danger: true,
        });
        if (!ok) return;
        try {
            await clearClosedAppointments();
            toast.success('History cleared');
        } catch {
            toast.error('Failed to clear records.');
        }
    }, [clearClosedAppointments, confirm, toast]);

    const selectTab = useCallback((tab) => {
        setActiveTab(tab);
        setVisibleCount(12);
    }, []);

    /* ---- Filtered data ---- */
    const tabFilteredAppointments = useMemo(() => {
        return (appointments || []).filter((app) => app.status === activeTab);
    }, [appointments, activeTab]);

    const visibleAppointments = useMemo(() => {
        return tabFilteredAppointments.slice(0, visibleCount).map((app) => ({
            ...app,
            favorite_item_image_url: parseImageUrls(
                app.favorite_item_image_url
            ),
        }));
    }, [tabFilteredAppointments, visibleCount]);

    const stats = useMemo(() => {
        const apts = appointments || [];
        return {
            pending: apts.filter((a) => a.status === 'pending').length,
            done: apts.filter((a) => a.status === 'done').length,
            cancelled: apts.filter((a) => a.status === 'cancelled').length,
            total: apts.length,
        };
    }, [appointments]);

    const isPending = activeTab === 'pending';

    return (
        <div className="space-y-6 pb-16 max-w-[1100px] mx-auto px-4 sm:px-6 mt-4">
            {/* ---- Header ---- */}
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
                <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#7a5c40] dark:text-[#b18a62]">
                        Clients
                    </p>
                    <h1 className="mt-2 font-serif text-[clamp(26px,2.6vw,34px)] leading-[1.1] text-foreground">
                        Appointments
                    </h1>
                    <p className="mt-1.5 text-[12.5px] tabular-nums text-muted-foreground">
                        {stats.pending} active · {appointmentsPagination.total}{' '}
                        total
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsAdding(true)}
                        className="flex items-center gap-2 h-9 px-4 bg-primary text-primary-foreground text-[10px] font-medium uppercase tracking-[0.16em] hover:opacity-90 active:scale-[0.97] transition-colors duration-150"
                    >
                        <Plus size={14} />
                        <span>New</span>
                    </button>
                    <button
                        onClick={handleClearHistory}
                        className="h-9 w-9 flex items-center justify-center bg-secondary border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors duration-150 active:scale-95"
                        title="Clear closed & void records"
                    >
                        <Trash2 size={15} />
                    </button>
                </div>
            </div>

            {/* ---- Summary strip ---- */}
            <div className="grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
                <StatCard
                    icon={<Calendar size={15} />}
                    label="Active"
                    value={stats.pending}
                    tone={STATUS_DATA.pending.tone}
                    active={activeTab === 'pending'}
                    onClick={() => selectTab('pending')}
                />
                <StatCard
                    icon={<Check size={15} />}
                    label="Closed"
                    value={stats.done}
                    tone={STATUS_DATA.done.tone}
                    active={activeTab === 'done'}
                    onClick={() => selectTab('done')}
                />
                <StatCard
                    icon={<X size={15} />}
                    label="Void"
                    value={stats.cancelled}
                    tone={STATUS_DATA.cancelled.tone}
                    active={activeTab === 'cancelled'}
                    onClick={() => selectTab('cancelled')}
                />
                <StatCard
                    icon={<History size={15} />}
                    label="All entries"
                    value={stats.total}
                    tone="bg-primary/10 text-primary "
                />
            </div>

            {/* ---- Tabs + count ---- */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                    <TabButton
                        active={activeTab === 'pending'}
                        onClick={() => selectTab('pending')}
                        label="Active"
                        count={stats.pending}
                        dot="bg-muted-foreground"
                    />
                    <TabButton
                        active={activeTab === 'done'}
                        onClick={() => selectTab('done')}
                        label="Closed"
                        count={stats.done}
                        dot="bg-primary"
                    />
                    <TabButton
                        active={activeTab === 'cancelled'}
                        onClick={() => selectTab('cancelled')}
                        label="Void"
                        count={stats.cancelled}
                        dot="bg-destructive"
                    />
                </div>
                <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70">
                    Showing {visibleAppointments.length} of{' '}
                    {tabFilteredAppointments.length} {activeTabLabel(activeTab)}{' '}
                    record{tabFilteredAppointments.length !== 1 ? 's' : ''}
                </p>
            </div>

            {/* ---- Content ---- */}
            {appointmentsLoading && (appointments || []).length === 0 ? (
                <LoadingState />
            ) : tabFilteredAppointments.length === 0 ? (
                <EmptyState
                    tab={activeTab}
                    onCreate={() => setIsAdding(true)}
                />
            ) : isPending ? (
                /* ---- Pending: Card grid ---- */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <>
                        {visibleAppointments.map((app) => (
                            <AppointmentCard
                                key={app.id}
                                appointment={app}
                                onUpdateStatus={handleUpdateStatus}
                                closingId={closingId}
                            />
                        ))}
                    </>
                </div>
            ) : (
                /* ---- Done / Void: Compact expandable list ---- */
                <div className="bg-card border border-border overflow-hidden">
                    {/* Table header (desktop) */}
                    <div className="hidden md:flex items-center gap-4 px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground/70 border-b border-border bg-secondary/40 ">
                        <div className="w-9" />
                        <div className="flex-1">Customer & Request</div>
                        <div className="w-[140px] text-right">Contact</div>
                        <div className="w-[80px] text-center">Status</div>
                        <div className="w-4" />
                    </div>
                    <>
                        {visibleAppointments.map((app) => (
                            <AppointmentHistoryRow
                                key={app.id}
                                appointment={app}
                            />
                        ))}
                    </>
                </div>
            )}

            {/* ---- Load more ---- */}
            {tabFilteredAppointments.length > visibleCount && (
                <div className="flex justify-center pt-4">
                    <button
                        onClick={() => setVisibleCount((v) => v + 12)}
                        className="flex items-center gap-2 px-6 py-3 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground border border-border hover:bg-secondary transition-colors duration-150"
                    >
                        <History size={14} className="text-primary" />
                        Load more (
                        {tabFilteredAppointments.length - visibleCount}{' '}
                        remaining)
                    </button>
                </div>
            )}

            {/* ---- New Appointment Modal ---- */}
            <ModernModal
                isOpen={isAdding}
                onClose={() => setIsAdding(false)}
                title="New Appointment"
                maxWidth="max-w-lg"
            >
                <form
                    onSubmit={handleCreateAppointment}
                    className="p-6 sm:p-8 space-y-6 bg-card"
                >
                    {/* Section: Customer */}
                    <div>
                        <SectionLabel
                            icon={<User size={11} />}
                            label="Customer"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                            <InputField
                                label="Full Name *"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                placeholder="e.g. Jean-Luc"
                                required
                                icon={<User size={12} />}
                            />
                            <InputField
                                label="Email"
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                placeholder="e.g. contact@bespoke.com"
                                icon={<Mail size={12} />}
                            />
                            <InputField
                                label="Phone *"
                                name="phone"
                                value={formData.phone}
                                onChange={handleInputChange}
                                placeholder="e.g. +33 00 000 0000"
                                required
                                icon={<Phone size={12} />}
                            />
                            <div className="flex flex-col gap-2">
                                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.16em] flex items-center gap-1.5">
                                    <Sparkles
                                        size={11}
                                        className="opacity-60"
                                    />
                                    Service *
                                </label>
                                <Select
                                    value={formData.service}
                                    onValueChange={(val) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            service: val,
                                        }))
                                    }
                                >
                                    <SelectTrigger className="h-11 bg-secondary border border-border px-3.5 text-[12px] font-medium focus:ring-0 focus:border-primary/50">
                                        <SelectValue placeholder="Select Service" />
                                    </SelectTrigger>
                                    <SelectContent className=" border-border bg-card">
                                        <SelectItem
                                            value="consultation"
                                            className="text-[11px] font-medium p-2.5"
                                        >
                                            Consultation
                                        </SelectItem>
                                        <SelectItem
                                            value="fitting"
                                            className="text-[11px] font-medium p-2.5"
                                        >
                                            Fitting Session
                                        </SelectItem>
                                        <SelectItem
                                            value="pickup"
                                            className="text-[11px] font-medium p-2.5"
                                        >
                                            Order Pickup
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    {/* Section: Scheduling */}
                    <div>
                        <SectionLabel
                            icon={<Calendar size={11} />}
                            label="Scheduling"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                            <div className="flex flex-col gap-2">
                                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.16em] flex items-center gap-1.5">
                                    <Calendar
                                        size={11}
                                        className="opacity-60"
                                    />
                                    Date *
                                </label>
                                <DatePicker
                                    required
                                    name="date"
                                    value={formData.date}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            date: e.target.value,
                                        }))
                                    }
                                    inputClassName="h-11 bg-secondary border border-border "
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.16em] flex items-center gap-1.5">
                                    <Clock size={11} className="opacity-60" />
                                    Time *
                                </label>
                                <TimePicker
                                    use12HourFormat
                                    value={
                                        formData.time
                                            ? parse(
                                                  formData.time,
                                                  'HH:mm',
                                                  new Date()
                                              )
                                            : new Date()
                                    }
                                    onChange={(date) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            time: format(date, 'HH:mm'),
                                        }))
                                    }
                                    className="h-11 bg-secondary border border-border "
                                />
                            </div>
                        </div>
                    </div>

                    {/* Notes / description */}
                    <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.16em] flex items-center gap-1.5">
                            <MessageSquare size={11} className="opacity-60" />
                            Request Notes
                        </label>
                        <textarea
                            name="message"
                            value={formData.message}
                            onChange={handleInputChange}
                            rows={4}
                            className="bg-secondary p-3.5 text-[13px] font-medium text-foreground border border-border outline-none focus:border-primary/50 transition-colors resize-none placeholder:text-muted-foreground leading-relaxed"
                            placeholder="What the customer asked for"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-border ">
                        <button
                            type="button"
                            onClick={() => setIsAdding(false)}
                            className="px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="h-10 px-6 bg-primary text-primary-foreground text-[10px] font-medium uppercase tracking-[0.16em] hover:opacity-90 active:scale-[0.97] transition-colors duration-150 disabled:opacity-50 flex items-center gap-2"
                        >
                            {isSubmitting ? (
                                <Loader2 className="animate-spin" size={14} />
                            ) : (
                                <Check size={14} />
                            )}
                            Confirm
                        </button>
                    </div>
                </form>
            </ModernModal>
        </div>
    );
};

export default AppointmentManager;
