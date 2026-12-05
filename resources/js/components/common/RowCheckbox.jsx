import React from 'react';
import { Check } from 'lucide-react';

// A checkbox in a table row is an 18px box that people tap with a thumb. The
// button is 36px, so the target is real rather than an 18px square with an
// invisible halo around it; the box is drawn inside, so the table looks the same.
//
// Role and state are explicit because this is a button behaving as a checkbox:
// without them a screen reader says "button", with no name and no selected
// state, eighteen times down the page.
const RowCheckbox = ({ checked, onToggle, label, className = '' }) => (
    <button
        type="button"
        role="checkbox"
        aria-checked={!!checked}
        aria-label={label}
        onClick={(event) => {
            event.stopPropagation();
            onToggle();
        }}
        className={`group/box mx-auto flex h-[36px] w-[36px] items-center justify-center outline-none focus-visible:ring-1 focus-visible:ring-primary/50 ${className}`}
    >
        <span
            aria-hidden="true"
            className={`flex h-[18px] w-[18px] items-center justify-center border transition-colors duration-150 ${
                checked
                    ? 'border-primary bg-primary'
                    : 'border-border group-hover/box:border-primary/50'
            }`}
        >
            {checked && <Check size={12} className="text-primary-foreground" />}
        </span>
    </button>
);

export default RowCheckbox;
