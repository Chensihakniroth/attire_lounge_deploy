import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { Clock } from 'lucide-react';

interface HouseTimeSelectProps {
    value: string;
    onChange: (value: string) => void;
    /** Shop hours, "HH:MM". Slots run from open to just before close. */
    start?: string;
    end?: string;
    stepMinutes?: number;
    id?: string;
    placeholder?: string;
    className?: string;
    /** 'field' is the storefront's line of type; 'control' is the bordered
     *  40px field used inside admin modals. */
    variant?: 'field' | 'control';
    ariaLabel?: string;
}

const toMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

const toLabel = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};

/** The shop speaks in twelve-hour time: 14:30 is "2:30 PM". */
export const formatTime = (time: string) => {
    const [rawHours, rawMinutes] = time.split(':').map(Number);
    if (Number.isNaN(rawHours) || Number.isNaN(rawMinutes)) return time;
    const suffix = rawHours >= 12 ? 'PM' : 'AM';
    const hours = rawHours % 12 === 0 ? 12 : rawHours % 12;
    return `${hours}:${String(rawMinutes).padStart(2, '0')} ${suffix}`;
};

/** Times are the shop's opening hours, not a free 24-hour clock: slots run
 *  every half hour between opening and closing, in a paper panel. */
const HouseTimeSelect: React.FC<HouseTimeSelectProps> = ({
    value,
    onChange,
    start = '10:00',
    end = '19:00',
    stepMinutes = 30,
    id,
    placeholder = 'Select a time',
    className = '',
    ariaLabel = 'Time',
    variant = 'field',
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    const slots = useMemo(() => {
        const from = toMinutes(start);
        const to = toMinutes(end);
        const out: string[] = [];
        for (let minutes = from; minutes < to; minutes += stepMinutes)
            out.push(toLabel(minutes));
        return out;
    }, [start, end, stepMinutes]);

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
                            ? value
                                ? 'text-foreground'
                                : 'text-muted-foreground'
                            : value
                              ? 'text-[#0d3542]'
                              : 'text-[#35505a]/85'
                    }
                >
                    {value ? formatTime(value) : placeholder}
                </span>
                <Clock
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
                    className="absolute left-0 right-0 z-40 mt-1 border border-[#0d3542]/15 bg-[#faf8f3] p-3 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]"
                >
                    <div className="max-h-[228px] overflow-y-auto">
                        <div className="grid grid-cols-3 gap-px">
                            {slots.map((slot) => {
                                const isSelected = slot === value;
                                return (
                                    <button
                                        key={slot}
                                        type="button"
                                        aria-pressed={isSelected}
                                        onClick={() => {
                                            onChange(slot);
                                            close(true);
                                        }}
                                        className={`py-2 text-[12.5px] font-light transition-colors duration-200 ${
                                            isSelected
                                                ? 'bg-[#0d3542] text-[#faf8f3]'
                                                : 'text-[#35505a] hover:bg-[#0d3542]/10 hover:text-[#0d3542]'
                                        }`}
                                    >
                                        {formatTime(slot)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                    <p className="mt-2 border-t border-[#0d3542]/10 pt-2 text-[10px] uppercase tracking-[0.16em] text-[#35505a]/70">
                        {formatTime(start)} to {formatTime(end)}, every{' '}
                        {stepMinutes} minutes
                    </p>
                </div>
            ) : null}
        </div>
    );
};

export default HouseTimeSelect;
