import React, { useState, useEffect, useRef } from 'react';

/**
 * QuickEditCell — Shared inline edit cell used by PosProductManager and ShoeManager.
 * Renders an input overlay on top of a table cell for quick editing price/stock.
 * Saves on Enter, cancels on Escape or blur.
 */
const QuickEditCell = ({ value, prefix, onSave, onClose }) => {
    const [val, setVal] = useState(value);
    const inputRef = useRef(null);

    useEffect(() => {
        if (inputRef.current) inputRef.current.focus();
    }, []);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            // Parse to integer so backend validation doesn't choke on strings/decimals
            const parsed = val === '' ? 0 : parseInt(val, 10);
            if (!isNaN(parsed) && parsed >= 0) {
                onSave(parsed);
            }
            onClose();
        } else if (e.key === 'Escape') {
            onClose();
        }
    };

    return (
        <div className="absolute inset-0 z-50 bg-secondary flex items-center px-4 ring-2 ring-inset ring-primary translate-y-0">
            {prefix && (
                <span className="text-[14px] font-medium text-primary mr-2">
                    {prefix}
                </span>
            )}
            <input
                ref={inputRef}
                value={val}
                onChange={(e) => setVal(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={onClose}
                className="flex-1 bg-transparent border-none outline-none text-[15.5px] font-medium text-foreground"
            />
            <div className="flex items-center gap-1 ml-2">
                <div className="px-2 py-1 bg-secondary border border-black/25 rounded text-[10px] font-medium uppercase text-primary">
                    Enter: Save
                </div>
            </div>
        </div>
    );
};

export default QuickEditCell;
