import React from 'react';
import { ShieldCheck } from 'lucide-react';

const MICRO =
    'text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground';

const SpendProgressBar = ({ currentSpend, isVip }) => {
    if (isVip) {
        return (
            <div className="flex items-center gap-2 border border-border px-3 py-2">
                <ShieldCheck
                    size={12}
                    strokeWidth={1.8}
                    className="shrink-0 text-primary"
                />
                <span className="text-[10px] uppercase tracking-[0.16em] text-foreground">
                    VIP account
                </span>
                <span className="text-[10.5px] text-muted-foreground">
                    tiers do not apply
                </span>
            </div>
        );
    }

    const tiers = [
        { label: '8%', threshold: 500 },
        { label: '10%', threshold: 1000 },
        { label: '15%', threshold: 1500 },
    ];

    const maxThreshold = 1500;
    const percentage = Math.min(100, (currentSpend / maxThreshold) * 100);
    const nextTier = tiers.find((t) => currentSpend < t.threshold);

    return (
        <div className="space-y-2">
            <div className="flex items-baseline justify-between">
                <span className={MICRO}>Spend tier</span>
                <span className="font-mono text-[11px] tabular-nums text-foreground">
                    ${currentSpend.toLocaleString()}
                    <span className="text-muted-foreground"> / $1,500</span>
                </span>
            </div>

            {/* Track */}
            <div className="relative h-1 w-full bg-secondary">
                <div
                    className="absolute inset-y-0 left-0 bg-primary transition-[width] duration-500 ease-out"
                    style={{ width: `${percentage}%` }}
                />
                {tiers.map((tier) => {
                    const reached = currentSpend >= tier.threshold;
                    return (
                        <span
                            key={tier.threshold}
                            className={`absolute inset-y-0 w-px ${
                                reached ? 'bg-primary' : 'bg-border'
                            }`}
                            style={{
                                left: `${(tier.threshold / maxThreshold) * 100}%`,
                            }}
                        />
                    );
                })}
            </div>

            {/* Tier labels */}
            <div className="relative h-3">
                {tiers.map((tier) => {
                    const reached = currentSpend >= tier.threshold;
                    return (
                        <span
                            key={tier.threshold}
                            className={`absolute -translate-x-1/2 font-mono text-[9.5px] tabular-nums ${
                                reached
                                    ? 'text-foreground'
                                    : 'text-muted-foreground/60'
                            }`}
                            style={{
                                left: `${(tier.threshold / maxThreshold) * 100}%`,
                            }}
                        >
                            {tier.label}
                        </span>
                    );
                })}
            </div>

            {nextTier && currentSpend > 0 && (
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    ${(nextTier.threshold - currentSpend).toLocaleString()} more
                    for {nextTier.label} off
                </p>
            )}
        </div>
    );
};

export default SpendProgressBar;
