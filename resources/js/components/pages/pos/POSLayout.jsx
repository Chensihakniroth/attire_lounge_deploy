import React from 'react';
import { Outlet } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { POSProvider } from './POSContext';
import POSHeader from './POSHeader';

const POSLayout = () => {
    return (
        // reducedMotion="user" so a cashier who has asked their OS for less
        // motion gets the till's state changes without the travel. Portals keep
        // React context, so the modals inherit this too.
        <MotionConfig reducedMotion="user">
            <POSProvider>
                <div
                    id="pos-root"
                    className="relative flex h-dvh w-screen flex-col overflow-hidden bg-background font-sans text-foreground"
                >
                    {/* Scoped Reset for Full Screen */}
                    <style
                        dangerouslySetInnerHTML={{
                            __html: `
                    html, body, #app { height: 100% !important; width: 100% !important; overflow: hidden !important; margin: 0; padding: 0; }
                `,
                        }}
                    />

                    <POSHeader />

                    <main className="relative flex flex-1 overflow-hidden">
                        <Outlet />
                    </main>
                </div>
            </POSProvider>
        </MotionConfig>
    );
};

export default POSLayout;
