import React from 'react';

/* ─── Form primitives ──────────────────────────────────────────────────── */

/**
 * Shared input style string used across all admin forms.
 * Apply via className: `className={inputBase}` or `className={`${inputBase} font-mono`}
 */
export const inputBase =
    'w-full border border-border bg-secondary px-4 py-3 text-[13.5px] text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-foreground/40';

/**
 * A section: a hairline frame with a ruled header. No icon plate, no tint.
 * Used in PosProductManager, DrinkManager, ProductEditor.
 */
export const Section = ({ title, subtitle, icon: Icon, children, action }) => (
    <section className="border border-border bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <div className="flex items-baseline gap-2">
                <h3 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-foreground">
                    {title}
                </h3>
                {subtitle && (
                    <p className="text-[11px] tabular-nums text-muted-foreground">
                        {subtitle}
                    </p>
                )}
            </div>
            {action}
        </div>
        <div className="p-5">{children}</div>
    </section>
);

/**
 * A labelled form field wrapper with optional hint text and char counter.
 * charCount / maxChars are used by ProductEditor's SEO fields.
 */
export const Field = ({ label, children, hint, charCount, maxChars }) => (
    <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
            <label className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {label}
            </label>
            {typeof maxChars === 'number' && (
                <span
                    className={`text-[10px] tabular-nums ${
                        charCount > maxChars
                            ? 'text-destructive'
                            : 'text-muted-foreground'
                    }`}
                >
                    {charCount}/{maxChars}
                </span>
            )}
        </div>
        {children}
        {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
);

/** A square check row: the admin's switch, without the pill. */
export const CheckRow = ({ label, checked, onChange, hint }) => (
    <button
        type="button"
        onClick={onChange}
        aria-pressed={checked}
        className="flex w-full items-start gap-3 py-1.5 text-left"
    >
        <span
            className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center border transition-colors duration-150 ${
                checked ? 'border-primary bg-primary' : 'border-border bg-card'
            }`}
        >
            {checked && (
                <svg
                    viewBox="0 0 10 8"
                    className="h-2 w-2.5"
                    aria-hidden="true"
                >
                    <path
                        d="M1 4l2.5 2.5L9 1"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        className="text-primary-foreground"
                    />
                </svg>
            )}
        </span>
        <span className="min-w-0">
            <span className="block text-[12.5px] text-foreground">{label}</span>
            {hint && (
                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    {hint}
                </span>
            )}
        </span>
    </button>
);

/**
 * A compact sidebar section with a small icon + bold title.
 * Used in PosProductManager and DrinkManager filter sidebars.
 */
export const SidebarSection = ({ title, icon: Icon, children }) => (
    <div className="border-b border-border">
        <div className="flex items-center gap-2.5 px-5 py-3">
            {Icon && <Icon size={12} className="text-muted-foreground" />}
            <h3 className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-foreground">
                {title}
            </h3>
        </div>
        <div className="px-5 pb-4">{children}</div>
    </div>
);

export default { inputBase, Section, Field, CheckRow, SidebarSection };
