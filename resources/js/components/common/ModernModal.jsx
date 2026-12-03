import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { modalIn, scrimIn } from '@/lib/motion';

/**
 * ModernModal - A standardized modal component for Attire Lounge.
 * Features: High-blur backdrop, brand-aligned colors, and consistent layering.
 */
const ModernModal = ({
    isOpen,
    onClose,
    children,
    title,
    maxWidth = 'max-w-2xl',
    showCloseButton = true,
    overflowVisible = false,
}) => {
    const panelRef = useRef(null);
    const previouslyFocused = useRef(null);

    // Prevent scrolling when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    // Close on Escape key
    useEffect(() => {
        if (!isOpen) return;
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    // Keyboard accessibility: remember the trigger element, auto-focus the first
    // field, trap Tab inside the dialog, and restore focus when it closes.
    useEffect(() => {
        if (!isOpen) return;

        previouslyFocused.current = document.activeElement;

        const getFocusables = () =>
            panelRef.current
                ? Array.from(
                      panelRef.current.querySelectorAll(
                          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
                      )
                  ).filter(
                      (el) =>
                          el.offsetParent !== null ||
                          el === document.activeElement
                  )
                : [];

        // Prefer a data-entry field over the close button for initial focus.
        const firstField =
            getFocusables().find(
                (el) =>
                    el.tagName === 'INPUT' ||
                    el.tagName === 'SELECT' ||
                    el.tagName === 'TEXTAREA'
            ) || getFocusables()[0];

        const raf = window.requestAnimationFrame(() => {
            if (firstField) firstField.focus();
            else panelRef.current?.focus();
        });

        // Trap Tab within the dialog.
        const handleTab = (e) => {
            if (e.key !== 'Tab') return;
            const els = getFocusables();
            if (els.length === 0) return;
            const first = els[0];
            const last = els[els.length - 1];

            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', handleTab);

        return () => {
            window.cancelAnimationFrame(raf);
            window.removeEventListener('keydown', handleTab);

            // Give focus back to whatever opened the modal.
            const prev = previouslyFocused.current;
            if (prev && typeof prev.focus === 'function' && prev.isConnected) {
                prev.focus();
            }
        };
    }, [isOpen]);

    if (typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            {isOpen ? (
                <div className="pointer-events-none fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6">
                    {/* Backdrop */}
                    <motion.div
                        onClick={onClose}
                        initial={scrimIn.initial}
                        animate={scrimIn.animate}
                        exit={scrimIn.exit}
                        transition={scrimIn.transition}
                        className="pointer-events-auto absolute inset-0 bg-[#0d3542]/40"
                    />

                    {/* Modal Content: arrives from just below, 8px, once. */}
                    <motion.div
                        ref={panelRef}
                        tabIndex={-1}
                        role="dialog"
                        aria-modal="true"
                        aria-label={title || 'Dialog'}
                        initial={modalIn.initial}
                        animate={modalIn.animate}
                        exit={modalIn.exit}
                        transition={modalIn.transition}
                        className={`pointer-events-auto relative flex max-h-[calc(100vh-2rem)] w-full flex-col ${maxWidth} border border-border bg-card font-sans shadow-[0_32px_64px_-40px_rgba(13,53,66,0.55)] outline-none sm:max-h-[calc(100vh-3rem)] ${overflowVisible ? 'overflow-visible' : 'overflow-hidden'}`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Standardized Header (If Title Provided) */}
                        {title && (
                            <div className="flex shrink-0 items-center justify-between border-b border-border px-7 py-5 sm:px-10">
                                <h2 className="font-serif text-[19px] leading-none text-foreground">
                                    {title}
                                </h2>
                                {showCloseButton && (
                                    <button
                                        onClick={onClose}
                                        aria-label="Close"
                                        className="inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                    >
                                        <X size={14} strokeWidth={1.5} />
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Standardized Close Button (If No Title) */}
                        {!title && showCloseButton && (
                            <div className="absolute top-4 right-5 z-[60]">
                                <button
                                    onClick={onClose}
                                    aria-label="Close"
                                    className="inline-flex h-8 w-8 items-center justify-center border border-border text-muted-foreground transition-colors duration-150 hover:border-foreground/30 hover:text-foreground"
                                >
                                    <X size={14} strokeWidth={1.5} />
                                </button>
                            </div>
                        )}

                        {/* Children Content */}
                        <div className="min-h-0 flex-1 overflow-y-auto">
                            {children}
                        </div>
                    </motion.div>
                </div>
            ) : null}
        </AnimatePresence>,
        document.body
    );
};

export default ModernModal;
