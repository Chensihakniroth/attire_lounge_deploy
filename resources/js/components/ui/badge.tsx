import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/**
 * One ink ramp, no colour names. The old variants carried green / yellow / blue /
 * emerald / red pairs, which is the habit this whole pass has been removing: a
 * status is a word or a dot, not a hue. `destructive` is the only escape, and it
 * is the same token every destructive control uses.
 */
const badgeVariants = cva(
    'inline-flex items-center border px-2 py-0.5 text-[10.5px] uppercase tracking-[0.14em] transition-colors',
    {
        variants: {
            variant: {
                default:
                    'border-transparent bg-primary text-primary-foreground',
                secondary: 'border-border bg-secondary text-foreground',
                destructive:
                    'border-destructive/40 bg-transparent text-destructive',
                outline: 'border-border text-foreground',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    }
);

export interface BadgeProps
    extends
        React.HTMLAttributes<HTMLDivElement>,
        VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
    return (
        <div className={cn(badgeVariants({ variant }), className)} {...props} />
    );
}

export { Badge, badgeVariants };
