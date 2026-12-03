/**
 * The house motion language, in one place.
 *
 * The rule is that motion explains a state change and then gets out of the way:
 * 4 to 8px of travel, 0.16s to 0.26s, one ease curve, no bounce, no scale above
 * 1.01, nothing that runs on its own while the operator is reading. A panel
 * opening, a rail collapsing, a tab handing over, a page arriving. That is it.
 *
 * `MotionConfig reducedMotion="user"` is mounted at the admin root and at the
 * POS root, so framer-motion turns these into instant state changes for anyone
 * who asks the OS for less motion. The matching CSS keyframes in app.css sit
 * behind a prefers-reduced-motion guard for the same reason.
 */

/** The one curve. Fast out, long settle, nothing overshooting. */
export const EASE_OUT = [0.22, 1, 0.36, 1];

export const DUR = {
    /** A control acknowledging a press. */
    press: 0.12,
    /** A popover or a chevron. */
    fast: 0.16,
    /** A page arriving, a panel settling. */
    base: 0.22,
    /** A drawer or a rail with real distance to cover. */
    slow: 0.3,
};

/**
 * For shared-layout glides (the active nav item, the active till tab). A spring
 * with this much damping arrives without a wobble.
 */
export const GLIDE = { type: 'spring', stiffness: 480, damping: 40, mass: 0.6 };

/** A dropdown, a menu, a small panel. */
export const panelIn = {
    initial: { opacity: 0, y: -4 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -3 },
    transition: { duration: DUR.fast, ease: EASE_OUT },
};

/** A modal. A little more travel than a menu because it comes from further. */
export const modalIn = {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 6 },
    transition: { duration: 0.2, ease: EASE_OUT },
};

/** The scrim behind a modal or a drawer. */
export const scrimIn = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: DUR.fast, ease: EASE_OUT },
};

/** A page arriving in the content well. Small on purpose: the copy is the event. */
export const pageIn = {
    initial: { opacity: 0, y: 5 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: DUR.base, ease: EASE_OUT },
};

/** One row or link joining a list it is already a member of. */
export const itemIn = (index = 0) => ({
    initial: { opacity: 0, x: -4 },
    animate: { opacity: 1, x: 0 },
    transition: {
        duration: DUR.fast,
        ease: EASE_OUT,
        delay: Math.min(index, 8) * 0.02,
    },
});
