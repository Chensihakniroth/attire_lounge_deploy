import React from 'react';

/**
 * The full-bleed loading state: the wordmark over one hairline that draws and
 * releases. Shared by the storefront route loader and the admin one, so the
 * two never disagree about how the house waits.
 */
const HouseLoader = ({ minHeight = 'min-h-[60vh]', label = 'Loading' }) => (
    <div
        className={`flex w-full items-center justify-center bg-background ${minHeight}`}
        role="status"
        aria-live="polite"
    >
        <div className="flex w-[180px] flex-col items-center">
            <p className="font-serif text-[19px] leading-none tracking-[0.04em] text-foreground">
                Attire Lounge
            </p>
            <div className="house-loader house-loader--xl mt-5 text-foreground">
                <span className="house-loader__track" />
                <span className="house-loader__bar" />
            </div>
            <span className="sr-only">{label}</span>
        </div>
    </div>
);

export default HouseLoader;
