import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { AlertTriangle } from 'lucide-react';
import ModernModal from '../common/ModernModal';
import { cn } from '@/lib/utils';

/**
 * Promise-based, styled confirmation dialog.
 *
 * Usage:
 *   const { confirm } = useConfirm();
 *   if (await confirm({ message: 'Delete 3 records?', danger: true })) { ... }
 *
 * A `window.uiConfirm()` shim is installed too, so legacy `confirm(...)` call
 * sites can be swapped with `await window.uiConfirm(...)`.
 */
const ConfirmContext = createContext({ confirm: () => Promise.resolve(false) });
export const useConfirm = () => useContext(ConfirmContext);

const DEFAULT_OPTIONS = {
    title: 'Are you sure?',
    message: '',
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
    danger: false,
};

export function ConfirmProvider({ children }) {
    const [state, setState] = useState(null);
    const resolveRef = useRef(null);

    const confirm = useCallback((options) => {
        const normalized =
            typeof options === 'string' ? { message: options } : options;

        return new Promise((resolve) => {
            resolveRef.current = resolve;
            setState({ ...DEFAULT_OPTIONS, ...normalized });
        });
    }, []);

    const settle = useCallback((result) => {
        setState(null);
        resolveRef.current?.(result);
        resolveRef.current = null;
    }, []);

    useEffect(() => {
        window.uiConfirm = confirm;
        return () => {
            if (window.uiConfirm === confirm) window.uiConfirm = undefined;
        };
    }, [confirm]);

    const value = useMemo(() => ({ confirm }), [confirm]);

    return (
        <ConfirmContext.Provider value={value}>
            {children}
            <ModernModal
                isOpen={!!state}
                onClose={() => settle(false)}
                title={state?.title}
                maxWidth="max-w-md"
            >
                {state && (
                    <div className="p-5">
                        <div className="flex items-start gap-3">
                            {state.danger && (
                                <AlertTriangle
                                    size={15}
                                    strokeWidth={1.8}
                                    className="mt-0.5 shrink-0 text-destructive"
                                />
                            )}
                            {state.message && (
                                <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-foreground">
                                    {state.message}
                                </p>
                            )}
                        </div>
                        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
                            <button
                                type="button"
                                onClick={() => settle(false)}
                                className="h-10 border border-border px-4 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                            >
                                {state.cancelLabel}
                            </button>
                            <button
                                type="button"
                                onClick={() => settle(true)}
                                className={cn(
                                    'h-10 px-4 text-[10.5px] uppercase tracking-[0.14em] transition-colors duration-150',
                                    state.danger
                                        ? 'bg-destructive text-primary-foreground hover:opacity-90'
                                        : 'bg-primary text-primary-foreground hover:opacity-90'
                                )}
                            >
                                {state.confirmLabel}
                            </button>
                        </div>
                    </div>
                )}
            </ModernModal>
        </ConfirmContext.Provider>
    );
}

export default ConfirmProvider;
