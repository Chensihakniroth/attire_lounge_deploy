import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

interface HouseDatePickerProps {
    value: string;
    onChange: (value: string) => void;
    /** Earliest selectable day, YYYY-MM-DD. Past days are disabled by default. */
    min?: string;
    id?: string;
    placeholder?: string;
    className?: string;
    /** 'field' is the storefront's line of type; 'control' is the bordered
     *  40px field used inside admin modals. */
    variant?: 'field' | 'control';
    ariaLabel?: string;
}

const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const pad = (n: number) => String(n).padStart(2, '0');
const toISO = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** The house calendar: paper panel, hairline rules, square days. Weeks start
 *  on Monday, which is what Cambodia uses. */
const HouseDatePicker: React.FC<HouseDatePickerProps> = ({
    value,
    onChange,
    min,
    id,
    placeholder = 'Select a date',
    className = '',
    ariaLabel = 'Date',
    variant = 'field',
}) => {
    const today = useMemo(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }, []);
    const minDate = useMemo(() => {
        if (!min) return today;
        const parsed = new Date(`${min}T00:00:00`);
        return Number.isNaN(parsed.getTime()) || parsed < today
            ? today
            : parsed;
    }, [min, today]);

    const selected = value ? new Date(`${value}T00:00:00`) : null;
    const [isOpen, setIsOpen] = useState(false);
    const [cursor, setCursor] = useState(() => {
        const base =
            selected && !Number.isNaN(selected.getTime()) ? selected : today;
        return new Date(base.getFullYear(), base.getMonth(), 1);
    });
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const close = useCallback((refocus = false) => {
        setIsOpen(false);
        if (refocus) triggerRef.current?.focus();
    }, []);

    useEffect(() => {
        if (!isOpen) return undefined;
        const onPointerDown = (event: MouseEvent) => {
            if (
                rootRef.current &&
                !rootRef.current.contains(event.target as Node)
            )
                close();
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close(true);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [isOpen, close]);

    // weeks of the visible month, Monday first, padded with nulls
    const cells = useMemo(() => {
        const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
        const offset = (first.getDay() + 6) % 7;
        const daysInMonth = new Date(
            cursor.getFullYear(),
            cursor.getMonth() + 1,
            0
        ).getDate();
        const out: (Date | null)[] = [];
        for (let i = 0; i < offset; i += 1) out.push(null);
        for (let day = 1; day <= daysInMonth; day += 1) {
            out.push(new Date(cursor.getFullYear(), cursor.getMonth(), day));
        }
        while (out.length % 7 !== 0) out.push(null);
        return out;
    }, [cursor]);

    const canGoBack =
        cursor.getFullYear() > minDate.getFullYear() ||
        (cursor.getFullYear() === minDate.getFullYear() &&
            cursor.getMonth() > minDate.getMonth());

    const display =
        selected && !Number.isNaN(selected.getTime())
            ? selected.toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
              })
            : '';

    const triggerClass =
        variant === 'control'
            ? `flex h-[46px] w-full items-center justify-between gap-3 border border-border bg-secondary px-3.5 text-left text-[13px] font-medium text-foreground transition-colors duration-150 hover:border-foreground/30 focus:border-foreground/40 focus:outline-none ${className}`
            : `flex w-full items-center justify-between gap-3 border-b border-[#0d3542]/20 bg-transparent py-3 text-left text-[15px] font-light text-[#0d3542] transition-colors duration-300 hover:border-[#0d3542]/40 focus:border-[#0d3542] focus:outline-none ${className}`;

    return (
        <div ref={rootRef} className="relative">
            <button
                ref={triggerRef}
                id={id}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                aria-label={ariaLabel}
                onClick={() => setIsOpen((open) => !open)}
                className={triggerClass}
            >
                <span
                    className={
                        variant === 'control'
                            ? display
                                ? 'text-foreground'
                                : 'text-muted-foreground'
                            : display
                              ? 'text-[#0d3542]'
                              : 'text-[#35505a]/85'
                    }
                >
                    {display || placeholder}
                </span>
                <CalendarDays
                    size={14}
                    className={`shrink-0 ${
                        variant === 'control'
                            ? 'text-muted-foreground'
                            : 'text-[#35505a]/85'
                    }`}
                />
            </button>

            {isOpen ? (
                <div
                    role="dialog"
                    aria-label={`${ariaLabel} picker`}
                    className="absolute left-0 right-0 z-40 mt-1 border border-[#0d3542]/15 bg-[#faf8f3] p-4 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]"
                >
                    <div className="flex items-center justify-between">
                        <button
                            type="button"
                            aria-label="Previous month"
                            disabled={!canGoBack}
                            onClick={() =>
                                setCursor(
                                    new Date(
                                        cursor.getFullYear(),
                                        cursor.getMonth() - 1,
                                        1
                                    )
                                )
                            }
                            className="p-1 text-[#35505a]/85 transition-colors duration-200 hover:text-[#0d3542] disabled:cursor-not-allowed disabled:opacity-25"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <p className="font-serif text-[16px] leading-none text-[#0d3542]">
                            {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
                        </p>
                        <button
                            type="button"
                            aria-label="Next month"
                            onClick={() =>
                                setCursor(
                                    new Date(
                                        cursor.getFullYear(),
                                        cursor.getMonth() + 1,
                                        1
                                    )
                                )
                            }
                            className="p-1 text-[#35505a]/85 transition-colors duration-200 hover:text-[#0d3542]"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>

                    <div className="mt-3 grid grid-cols-7 gap-y-1 text-center">
                        {WEEKDAYS.map((day, index) => (
                            <span
                                key={`${day}-${index}`}
                                className="pb-1 text-[9.5px] uppercase tracking-[0.18em] text-[#35505a]/60"
                            >
                                {day}
                            </span>
                        ))}

                        {cells.map((date, index) => {
                            if (!date) return <span key={`empty-${index}`} />;
                            const iso = toISO(date);
                            const isPast = date < minDate;
                            const isSelected = iso === value;
                            const isToday = iso === toISO(today);
                            return (
                                <button
                                    key={iso}
                                    type="button"
                                    disabled={isPast}
                                    aria-label={date.toLocaleDateString(
                                        'en-GB',
                                        {
                                            day: 'numeric',
                                            month: 'long',
                                            year: 'numeric',
                                        }
                                    )}
                                    aria-pressed={isSelected}
                                    onClick={() => {
                                        onChange(iso);
                                        close(true);
                                    }}
                                    className={`relative mx-auto flex h-8 w-8 items-center justify-center text-[12.5px] font-light transition-colors duration-200 ${
                                        isSelected
                                            ? 'bg-[#0d3542] text-[#faf8f3]'
                                            : isPast
                                              ? 'cursor-not-allowed text-[#35505a]/25'
                                              : 'text-[#35505a] hover:bg-[#0d3542]/10 hover:text-[#0d3542]'
                                    }`}
                                >
                                    {date.getDate()}
                                    {isToday && !isSelected ? (
                                        <span className="absolute bottom-1 h-[2px] w-[10px] bg-[#8b6b4d]" />
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>

                    <p className="mt-3 border-t border-[#0d3542]/10 pt-2 text-[10px] uppercase tracking-[0.16em] text-[#35505a]/70">
                        Monday to Sunday
                    </p>
                </div>
            ) : null}
        </div>
    );
};

export default HouseDatePicker;
