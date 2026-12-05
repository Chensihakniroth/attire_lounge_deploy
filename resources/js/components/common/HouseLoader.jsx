import React from 'react';

/**
 * The full-bleed loading state: one hairline that draws and releases. Shared by
 * the storefront route loader and the admin one, so the two never disagree
 * about how the house waits. No wordmark — the animation carries it.
 */
const HouseLoader = ({ minHeight = 'min-h-[60vh]', label = 'Loading' }) => (
    <div
        className={`flex w-full items-center justify-center bg-background ${minHeight}`}
        role="status"
        aria-live="polite"
    >
        <div className="flex flex-col items-center">
            <div className="house-loader house-loader--xl text-foreground">
                <span className="house-loader__track" />
                <span className="house-loader__bar" />
            </div>
            <span className="sr-only">{label}</span>
        </div>
    </div>
);

export default HouseLoader;
