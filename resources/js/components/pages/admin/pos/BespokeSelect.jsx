import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check, Plus } from 'lucide-react';

/**
 * BespokeSelect — shared dropdown for the POS product manager and the drink manager.
 *
 * HouseSelect covers plain choice lists; this exists for the two things it does
 * not: action items ("+ New category", which call onAction instead of onChange)
 * and direction detection for panels near the foot of a long table. The look is
 * HouseSelect's `control` variant exactly, so a dropdown is a dropdown wherever
 * the user meets one.
 */
const BespokeSelect = ({
    value,
    options,
    onChange,
    onAction,
    placeholder = 'Select',
    className = '',
    direction = 'down',
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [calculatedDirection, setCalculatedDirection] = useState(direction);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (isOpen && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            if (spaceBelow < 300) {
                setCalculatedDirection('up');
            } else {
                setCalculatedDirection('down');
            }
        }
    }, [isOpen]);

    const handleOptionClick = (val, isActionItem) => {
        if (isActionItem && onAction) {
            onAction(val);
        } else {
            onChange(val);
            setIsOpen(false);
        }
    };

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <button
                type="button"
                role="combobox"
                aria-expanded={isOpen}
                onClick={() => setIsOpen(!isOpen)}
                className="flex h-[46px] w-full items-center justify-between gap-3 border border-border bg-secondary px-3.5 text-left text-[13px] font-medium text-foreground transition-colors duration-150 hover:border-foreground/30 focus:border-foreground/40 focus:outline-none"
            >
                <span
                    className={`truncate ${value ? 'text-foreground' : 'text-muted-foreground'}`}
                >
                    {value || placeholder}
                </span>
                <ChevronDown
                    size={14}
                    strokeWidth={1.8}
                    className={`shrink-0 text-muted-foreground transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                    }`}
                />
            </button>

            {isOpen && (
                <div
                    role="listbox"
                    className={`absolute left-0 right-0 z-40 border border-border bg-background py-1 shadow-[0_24px_48px_-32px_rgba(13,53,66,0.45)] ${
                        calculatedDirection === 'up'
                            ? 'animate-panel-in-up bottom-full mb-1'
                            : 'animate-panel-in mt-1'
                    }`}
                >
                    <div className="attire-scrollbar max-h-72 overflow-y-auto">
                        {options.map((option, i) => {
                            const isString = typeof option === 'string';
                            const label = isString ? option : option.label;
                            const val = isString ? option : option.value;
                            const isAction = !isString && option.isAction;
                            const isSelected = val === value;

                            return (
                                <button
                                    key={i}
                                    type="button"
                                    role="option"
                                    aria-selected={isSelected}
                                    onClick={() =>
                                        handleOptionClick(val, isAction)
                                    }
                                    className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px] leading-[1.4] transition-colors duration-150 ${
                                        isAction
                                            ? 'mt-1 border-t border-border text-foreground hover:bg-secondary'
                                            : isSelected
                                              ? 'bg-secondary text-foreground'
                                              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                                    }`}
                                >
                                    <span className="truncate">{label}</span>
                                    {isSelected && (
                                        <Check
                                            size={13}
                                            strokeWidth={2}
                                            className="shrink-0 text-foreground"
                                        />
                                    )}
                                    {isAction && (
                                        <Plus
                                            size={13}
                                            strokeWidth={1.8}
                                            className="shrink-0 text-muted-foreground"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default BespokeSelect;
