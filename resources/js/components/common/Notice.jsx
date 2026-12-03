import React from 'react';
import { RotateCcw } from 'lucide-react';

// The house notice: a rule on the left, a sentence, and a way out. It exists
// because a failed fetch that only reaches the console leaves the operator
// staring at an empty table and assuming the shop has no data.
//
// `role="alert"` only for errors, so a screen reader interrupts for a failure but
// not for a status line.
const TONES = {
    info: 'border-l-primary',
    success: 'border-l-primary',
    error: 'border-l-destructive',
};

const Notice = ({
    tone = 'info',
    children,
    onRetry,
    retryLabel = 'Try again',
    className = '',
}) => {
    if (!children) return null;

    return (
        <div
            role={tone === 'error' ? 'alert' : 'status'}
            className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-l-2 ${
                TONES[tone] || TONES.info
            } bg-secondary px-4 py-3 ${className}`}
        >
            <p className="text-[12.5px] leading-relaxed text-foreground">
                {children}
            </p>

            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="press inline-flex h-8 shrink-0 items-center gap-1.5 border border-border px-2.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-foreground hover:bg-background"
                >
                    <RotateCcw size={12} strokeWidth={1.8} />
                    {retryLabel}
                </button>
            )}
        </div>
    );
};

export default Notice;
