import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface HouseSelectOption {
    value: string;
    label: string;
}

interface HouseSelectProps {
    options: HouseSelectOption[];
    value: string;
    onChange: (value: string) => void;
    /** 'field' sits in a form as a line of type; 'inline' is a text control;
     *  'boxed' is the bordered control used in the listing's filter row;
     *  'control' is the bordered field used inside admin modals. */
    variant?: 'field' | 'inline' | 'boxed' | 'control';
    /** Rendered before the current label in the inline variant, e.g. "Sort:". */
    prefix?: string;
    id?: string;
    ariaLabel?: string;
    placeholder?: string;
    className?: string;
    panelClassName?: string;
}

const OPTION_BASE =
    'block w-full px-4 py-2.5 text-left text-[13px] leading-[1.4] transition-colors duration-200';

/**
 * The house dropdown: a paper panel on a hairline, no blur, no rounded corners.
 * Keyboard follows the combobox pattern — focus stays on the trigger and
 * aria-activedescendant tracks the highlighted option.
 */
const HouseSelect: React.FC<HouseSelectProps> = ({
    options,
    value,
    onChange,
    variant = 'field',
    prefix,
    id,
    ariaLabel,
    placeholder = 'Select',
    className = '',
    panelClassName = '',
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const generatedId = useId();
    const listId = id ? `${id}-listbox` : `${generatedId}-listbox`;
    const optionId = (index: number) => `${listId}-option-${index}`;

    const selectedIndex = options.findIndex((option) => option.value === value);
    const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

    const close = useCallback((refocus = false) => {
        setIsOpen(false);
        setActiveIndex(-1);
        if (refocus) triggerRef.current?.focus();
    }, []);

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleClickOutside = (event: MouseEvent) => {
            if (
                rootRef.current &&
                !rootRef.current.contains(event.target as Node)
            )
                close();
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, close]);

    const open = () => {
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
        setIsOpen(true);
    };

    const commit = (index: number) => {
        const option = options[index];
        if (option) onChange(option.value);
        close(true);
    };

    const handleTriggerKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (!isOpen) {
                open();
                return;
            }
            setActiveIndex((index) => {
                const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
                return Math.min(Math.max(next, 0), options.length - 1);
            });
            return;
        }
        if (event.key === 'Home' && isOpen) {
            event.preventDefault();
            setActiveIndex(0);
            return;
        }
        if (event.key === 'End' && isOpen) {
            event.preventDefault();
            setActiveIndex(options.length - 1);
            return;
        }
        if ((event.key === 'Enter' || event.key === ' ') && isOpen) {
            event.preventDefault();
            if (activeIndex >= 0) commit(activeIndex);
            return;
        }
        if (event.key === 'Escape' && isOpen) {
            event.preventDefault();
            close(true);
        }
    };

    const triggerClass =
        variant === 'field'
            ? `flex w-full items-center justify-between gap-3 border-b border-[#0d3542]/20 bg-transparent py-3 text-left text-[15px] font-light text-[#0d3542] transition-colors duration-300 hover:border-[#0d3542]/40 focus:border-[#0d3542] focus:outline-none ${className}`
            : variant === 'control'
              ? `flex h-[46px] w-full items-center justify-between gap-3 border border-border bg-secondary px-3.5 text-left text-[13px] font-medium text-foreground transition-colors duration-150 hover:border-foreground/30 focus:border-foreground/40 focus:outline-none ${className}`
              : variant === 'boxed'
                ? `flex w-full items-center justify-between gap-3 whitespace-nowrap border border-[#0d3542]/25 px-4 py-2 text-[10.5px] uppercase tracking-[0.18em] transition-colors duration-300 hover:border-[#0d3542]/50 focus:border-[#0d3542] focus:outline-none ${className}`
                : `flex items-center gap-2 whitespace-nowrap pb-1.5 text-[11px] uppercase tracking-[0.18em] text-[#35505a]/85 transition-colors duration-300 hover:text-[#0d3542] focus:text-[#0d3542] focus:outline-none ${className}`;

    const panelClass =
        variant === 'field'
            ? `absolute left-0 right-0 z-40 mt-1 border border-[#0d3542]/15 bg-[#faf8f3] py-1 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)] ${panelClassName} animate-panel-in`
            : variant === 'control'
              ? `absolute left-0 right-0 z-40 mt-1 border border-border bg-background py-1 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)] ${panelClassName} animate-panel-in`
              : variant === 'boxed'
                ? `absolute left-0 right-0 z-40 mt-2 w-[240px] border border-[#0d3542]/15 bg-[#faf8f3] p-3 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)] md:left-auto md:right-0 ${panelClassName} animate-panel-in`
                : `absolute right-0 z-40 mt-2 w-[220px] border border-[#0d3542]/15 bg-[#faf8f3] p-3 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)] ${panelClassName} animate-panel-in`;

    return (
        <div ref={rootRef} className="relative">
            <button
                ref={triggerRef}
                id={id}
                type="button"
                role="combobox"
                aria-controls={listId}
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                aria-label={ariaLabel}
                aria-activedescendant={
                    isOpen && activeIndex >= 0
                        ? optionId(activeIndex)
                        : undefined
                }
                onClick={() => (isOpen ? close() : open())}
                onKeyDown={handleTriggerKeyDown}
                className={`${triggerClass} press`}
            >
                <span
                    className={
                        variant === 'inline'
                            ? 'flex items-center gap-2'
                            : 'truncate'
                    }
                >
                    {prefix ? (
                        <span className="text-[#35505a]/85">{prefix}</span>
                    ) : null}
                    <span
                        className={
                            variant === 'control'
                                ? selected
                                    ? 'text-foreground'
                                    : 'text-muted-foreground'
                                : selected
                                  ? 'text-[#0d3542]'
                                  : 'text-[#35505a]/85'
                        }
                    >
                        {selected ? selected.label : placeholder}
                    </span>
                </span>
                <ChevronDown
                    size={variant === 'inline' ? 12 : 14}
                    className={`shrink-0 transition-transform duration-300 ${
                        variant === 'control'
                            ? 'text-muted-foreground'
                            : 'text-[#35505a]/85'
                    } ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            {isOpen ? (
                <div
                    id={listId}
                    role="listbox"
                    aria-label={ariaLabel}
                    className={panelClass}
                >
                    <div
                        className={
                            variant === 'field' || variant === 'control'
                                ? ''
                                : 'divide-y divide-[#0d3542]/10'
                        }
                    >
                        {options.map((option, index) => {
                            const isSelected = option.value === value;
                            const isActive = index === activeIndex;
                            return (
                                <button
                                    key={option.value}
                                    id={optionId(index)}
                                    type="button"
                                    role="option"
                                    aria-selected={isSelected}
                                    tabIndex={-1}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onClick={() => commit(index)}
                                    className={`${OPTION_BASE} ${
                                        variant === 'control'
                                            ? `${isActive ? 'bg-secondary' : ''} ${isSelected ? 'text-foreground' : 'text-muted-foreground'} hover:text-foreground`
                                            : `${isActive ? 'bg-[#0d3542]/10' : ''} ${isSelected ? 'text-[#0d3542]' : 'text-[#35505a]/85'} hover:text-[#0d3542]`
                                    }`}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            ) : null}
        </div>
    );
};

export default HouseSelect;
