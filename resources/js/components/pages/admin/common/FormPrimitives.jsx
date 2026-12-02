import React from 'react';

/* ─── Cyber-Bespoke Form Components ────────────────────────────────────── */

/**
 * Shared input style string used across all admin forms.
 * Apply via className: `className={inputBase}` or `className={\`${inputBase} font-mono\`}`
 */
export const inputBase =
    'w-full bg-black/5 border border-black/5 py-3.5 px-4 text-gray-900 text-sm focus:border-primary outline-none transition-colors duration-150 placeholder:text-gray-300 ';

/**
 * A card-style section with a header strip (icon + title + subtitle).
 * Used in PosProductManager, DrinkManager, ProductEditor.
 */
export const Section = ({
    title,
    subtitle,
    icon: Icon,
    children,
    accent = false,
}) => (
    <div
        className={` border transition-colors ${accent ? 'border-primary/15 bg-primary/[0.02]' : 'border-black/5 bg-white/50 '}`}
    >
        <div className="px-5 py-4 border-b border-black/5 flex items-center gap-3">
            {Icon && (
                <div
                    className={`w-8 h-8 flex items-center justify-center ${accent ? 'bg-primary/10' : 'bg-secondary'}`}
                >
                    <Icon
                        size={16}
                        className={
                            accent ? 'text-primary' : 'text-muted-foreground'
                        }
                    />
                </div>
            )}
            <div>
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-[0.15em]">
                    {title}
                </h3>
                {subtitle && (
                    <p className="text-[9px] text-muted-foreground/40 uppercase tracking-[0.16em] mt-0.5">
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
            <label className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-[0.15em] ml-0.5">
                {label}
            </label>
            {maxChars && (
                <span
                    className={`text-[9px] font-bold tabular-nums ${charCount > maxChars ? 'text-red-400' : 'text-gray-300 '}`}
                >
                    {charCount}/{maxChars}
                </span>
            )}
        </div>
        {children}
        {hint && (
            <p className="text-[9px] text-gray-300 uppercase tracking-[0.16em] ml-0.5">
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
    <div className="border-b border-black/5 ">
        <div className="px-5 py-3 flex items-center gap-2.5">
            {Icon && <Icon size={12} className="text-primary" />}
            <h3 className="text-[10px] font-medium text-gray-900 uppercase tracking-[0.2em]">
                {title}
            </h3>
        </div>
        <div className="px-5 pb-4">{children}</div>
    </div>
);
