import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronDown, X } from 'lucide-react';
import { Calendar } from './calendar';
import { cn } from '@/lib/utils';

/**
 * DatePicker — a field that opens a calendar.
 *
 * Same contract as before (value / onChange({target:{name,value}}) / minDate /
 * inputClassName), so the pages already using it keep working, including the
 * ones that hand in their own heavy input styling. What changed is the dress and
 * the edges: square hairline field, ink-on-navy selection, Escape closes, and
 * body scroll is restored to whatever it was before opening.
 */
export default function DatePicker({
    value,
    onChange,
    label,
    placeholder = 'Select date',
    name,
    required = false,
    minDate,
    className,
    inputClassName,
    showIcon = true,
    showChevron = true,
    error,
}) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return undefined;

        const onKeyDown = (event) => {
            if (event.key === 'Escape') setIsOpen(false);
        };
        const previousOverflow = document.body.style.overflow;

        document.addEventListener('keydown', onKeyDown);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen]);

    const asDate = (iso) => new Date(`${iso}T00:00:00`);
    const displayDate = value
        ? asDate(value).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
          })
        : '';
    const longDate = value
        ? asDate(value).toLocaleDateString('en-US', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
          })
        : '';

    const handleSelect = (date) => {
        if (!date) return;
        const formatted = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0'),
        ].join('-');
        onChange({ target: { name, value: formatted } });
        setIsOpen(false);
    };

    return (
        <div ref={containerRef} className={cn('relative w-full', className)}>
            {label && (
                <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    {label}
                    {required && <span className="text-destructive"> *</span>}
                </p>
            )}

            <button
                type="button"
                onClick={() => setIsOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                className={cn(
                    'flex w-full items-center justify-between gap-2 border border-border bg-transparent px-3 py-2 text-left text-[12.5px] transition-colors duration-150',
                    'hover:border-foreground/30 focus-visible:border-foreground/40',
                    error && 'border-destructive',
                    inputClassName
                )}
            >
                <span className="flex min-w-0 items-center gap-2">
                    {showIcon && (
                        <CalendarIcon
                            size={13}
                            strokeWidth={1.5}
                            className="shrink-0 text-muted-foreground"
                        />
                    )}
                    <span
                        className={cn(
                            'truncate tabular-nums',
                            value ? 'text-foreground' : 'text-muted-foreground'
                        )}
                    >
                        {displayDate || placeholder}
                    </span>
                </span>

                {showChevron && (
                    <ChevronDown
                        size={12}
                        strokeWidth={1.5}
                        className={cn(
                            'shrink-0 text-muted-foreground transition-transform duration-150',
                            isOpen && 'rotate-180'
                        )}
                    />
                )}
            </button>

            {error && (
                <p className="mt-1 text-[11px] text-destructive">{error}</p>
            )}

            {typeof document !== 'undefined' &&
                isOpen &&
                createPortal(
                    <div className="fixed inset-0 z-[200000] flex items-center justify-center p-4">
                        <button
                            type="button"
                            aria-label="Close date picker"
                            onClick={() => setIsOpen(false)}
                            className="animate-scrim-in absolute inset-0 cursor-default bg-[#0d3542]/35"
                        />

                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Pick a date"
                            className="animate-rise-in relative w-full max-w-[340px] border border-border bg-card shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)]"
                        >
                            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
                                <div className="min-w-0">
                                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                                        Pick a date
                                    </p>
                                    <p className="mt-1 truncate text-[12.5px] tabular-nums text-foreground">
                                        {longDate || 'Nothing selected'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsOpen(false)}
                                    aria-label="Close"
                                    className="p-1 text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                >
                                    <X size={14} strokeWidth={1.5} />
                                </button>
                            </div>

                            <div className="px-3 py-3">
                                <Calendar
                                    mode="single"
                                    selected={value ? asDate(value) : undefined}
                                    onSelect={handleSelect}
                                    disabled={(date) =>
                                        minDate ? date < asDate(minDate) : false
                                    }
                                    initialFocus
                                />
                            </div>

                            <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
                                <button
                                    type="button"
                                    onClick={() => handleSelect(new Date())}
                                    className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                >
                                    Today
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsOpen(false)}
                                    className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
