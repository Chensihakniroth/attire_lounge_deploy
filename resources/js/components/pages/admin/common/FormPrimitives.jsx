import React from 'react';

/* ─── Cyber-Bespoke Form Components ────────────────────────────────────── */

/**
 * Shared input style string used across all admin forms.
 * Apply via className: `className={inputBase}` or `className={\`${inputBase} font-mono\`}`
 */
export const inputBase =
    'w-full bg-black/5 dark:bg-background border border-black/5 dark:border-border rounded-xl py-3.5 px-4 text-gray-900 dark:text-foreground text-sm focus:border-primary outline-none transition-all placeholder:text-gray-300 dark:placeholder:text-white/10';

/**
 * A card-style section with a header strip (icon + title + subtitle).
 * Used in PosProductManager, DrinkManager, ProductEditor.
 */
export const Section = ({ title, subtitle, icon: Icon, children, accent = false }) => (
    <div
        className={`rounded-2xl border transition-colors ${accent ? 'border-primary/15 bg-primary/[0.02]' : 'border-black/5 dark:border-border bg-white/50 dark:bg-card/50'}`}
    >
        <div className="px-5 py-4 border-b border-black/5 dark:border-border/50 flex items-center gap-3">
            {Icon && (
                <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent ? 'bg-primary/10' : 'bg-black/5 dark:bg-white/5'}`}
                >
                    <Icon
                        size={16}
                        className={
                            accent
                                ? 'text-primary'
                                : 'text-gray-400 dark:text-muted-foreground'
                        }
                    />
                </div>
            )}
            <div>
                <h3 className="text-xs font-bold text-gray-900 dark:text-foreground uppercase tracking-[0.15em]">
                    {title}
                </h3>
                {subtitle && (
                    <p className="text-[9px] text-gray-400 dark:text-muted-foreground/40 uppercase tracking-widest mt-0.5">
                        {subtitle}
                    </p>
                )}
            </div>
        </div>
        <div className="p-5">{children}</div>
    </div>
);

/**
 * A labelled form field wrapper with optional hint text and char counter.
 * charCount / maxChars are used by ProductEditor's SEO fields.
 */
export const Field = ({ label, children, hint, charCount, maxChars }) => (
    <div className="space-y-1.5">
        <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold text-gray-400 dark:text-muted-foreground/50 uppercase tracking-[0.15em] ml-0.5">
                {label}
            </label>
            {maxChars && (
                <span
                    className={`text-[9px] font-bold tabular-nums ${charCount > maxChars ? 'text-red-400' : 'text-gray-300 dark:text-muted-foreground/20'}`}
                >
                    {charCount}/{maxChars}
                </span>
            )}
        </div>
        {children}
        {hint && (
            <p className="text-[9px] text-gray-300 dark:text-muted-foreground/20 uppercase tracking-widest ml-0.5">
                {hint}
            </p>
        )}
    </div>
);

/**
 * A compact sidebar section with a small icon + bold title.
 * Used in PosProductManager and DrinkManager filter sidebars.
 */
export const SidebarSection = ({ title, icon: Icon, children }) => (
    <div className="border-b border-black/5 dark:border-border/50">
        <div className="px-5 py-3 flex items-center gap-2.5">
            {Icon && (
                <Icon
                    size={12}
                    className="text-primary"
                />
            )}
            <h3 className="text-[10px] font-black text-gray-900 dark:text-foreground uppercase tracking-[0.2em]">
                {title}
            </h3>
        </div>
        <div className="px-5 pb-4">{children}</div>
    </div>
);
