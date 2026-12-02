import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * The wordmark over a hairline that sweeps across it, for the moment a route
 * chunk is fetched. Two spinning rings and a pulsing diamond used to sit here
 * with "Loading Excellence" under them, which is not a thing the house says.
 */
const LoadingSpinner = () => {
    const reduceMotion = useReducedMotion();

    return (
        <div
            className="flex min-h-[60vh] items-center justify-center bg-[#faf8f3]"
            role="status"
            aria-live="polite"
        >
            <div className="w-full max-w-[210px] px-8">
                <p className="text-center text-[10.5px] uppercase tracking-[0.28em] text-[#35505a]/85">
                    Attire Lounge
                </p>

                <div className="relative mt-4 h-px w-full overflow-hidden bg-[#0d3542]/12">
                    {reduceMotion ? (
                        <div className="absolute inset-y-0 left-0 w-1/2 bg-[#0d3542]/60" />
                    ) : (
                        <motion.div
                            className="absolute inset-y-0 left-0 w-1/3 bg-[#0d3542]"
                            animate={{ x: ['-110%', '310%'] }}
                            transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
                        />
                    )}
                </div>

                <span className="sr-only">Loading</span>
            </div>
        </div>
    );
};

export default LoadingSpinner;