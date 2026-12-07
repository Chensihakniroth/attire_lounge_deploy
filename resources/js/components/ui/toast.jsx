import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, Info, X, XCircle } from 'lucide-react';

/**
 * Minimal toast system for the admin panel.
 *
 * Usage (inside the provider tree):
 *   const { toast } = useToast();
 *   toast.success('Saved');
 *   toast.error('Could not save invoice.');
 *   toast.info('Refreshing');
 *
 * A global `window.uiToast` shim is also installed so non-React helpers can
 * surface feedback without a hook.
 */
const ToastContext = createContext({ toast: () => {} });
export const useToast = () => useContext(ToastContext);

const TYPE_META = {
    success: { icon: Check, tone: 'text-primary', rule: 'bg-primary' },
    error: { icon: XCircle, tone: 'text-destructive', rule: 'bg-destructive' },
    warning: {
        icon: AlertTriangle,
        tone: 'text-destructive',
        rule: 'bg-destructive',
    },
    info: { icon: Info, tone: 'text-muted-foreground', rule: 'bg-border' },
};

const DURATION_MS = 4000;
let toastSeq = 0;

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const dismiss = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const push = useCallback(
        (type, title, description) => {
            const id = ++toastSeq;
            setToasts((prev) => [...prev, { id, type, title, description }]);
            window.setTimeout(() => dismiss(id), DURATION_MS);
            return id;
        },
        [dismiss]
    );

    const toast = useMemo(() => {
        const fn = (title, description) => push('info', title, description);
        fn.success = (title, description) =>
            push('success', title, description);
        fn.error = (title, description) => push('error', title, description);
        fn.warning = (title, description) =>
            push('warning', title, description);
        fn.info = (title, description) => push('info', title, description);
        fn.dismiss = dismiss;
        return fn;
    }, [push, dismiss]);

    // Global shim for non-hook helpers.
    useEffect(() => {
        window.uiToast = toast;
        return () => {
            if (window.uiToast === toast) window.uiToast = undefined;
        };
    }, [toast]);

    const value = useMemo(() => ({ toast }), [toast]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            {typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="pointer-events-none fixed bottom-5 left-5 z-[999998] flex max-w-[92vw] flex-col items-start gap-2 sm:max-w-md"
                        aria-live="polite"
                    >
                        {toasts.map((t) => {
                            const meta = TYPE_META[t.type] || TYPE_META.info;
                            const Icon = meta.icon;
                            return (
                                <div
                                    key={t.id}
                                    className="pointer-events-auto relative flex w-full items-start gap-2.5 border border-border bg-card px-3 py-2.5"
                                >
                                    <Icon
                                        size={13}
                                        strokeWidth={2}
                                        className={`mt-0.5 shrink-0 ${meta.tone}`}
                                    />

                                    <div className="min-w-0 flex-1">
                                        <p className="text-[12.5px] leading-snug text-foreground">
                                            {t.title}
                                        </p>
                                        {t.description && (
                                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                                                {t.description}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => dismiss(t.id)}
                                        aria-label="Dismiss notification"
                                        className="shrink-0 border border-transparent p-0.5 text-muted-foreground transition-colors duration-150 hover:border-border hover:text-foreground"
                                    >
                                        <X size={12} strokeWidth={2} />
                                    </button>

                                    {/* Micro Progress Line */}
                                    <span
                                        aria-hidden
                                        className={`pointer-events-none absolute bottom-0 left-0 h-px w-full origin-left ${meta.rule} opacity-40`}
                                    />
                                </div>
                            );
                        })}
                    </div>,
                    document.body
                )}
        </ToastContext.Provider>
    );
}

export default ToastProvider;
