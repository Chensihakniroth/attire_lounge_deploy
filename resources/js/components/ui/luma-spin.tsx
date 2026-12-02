import React from 'react';
import { cn } from '@/lib/utils';

interface LumaSpinProps {
    className?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}

/**
 * The house loading mark: one hairline with a segment travelling along it.
 *
 * This used to be two rotating inset rings (LumaSpin), which is a different
 * product's language. The name is kept because a dozen admin pages already
 * render it, but what they render is now the hairline: sized by the same prop,
 * coloured by whatever ink it inherits.
 */
export const LumaSpin = ({ className, size = 'md' }: LumaSpinProps) => (
    <div
        className={cn('house-loader', `house-loader--${size}`, className)}
        role="status"
        aria-label="Loading"
    >
        <span className="house-loader__track" />
        <span className="house-loader__bar" />
    </div>
);
