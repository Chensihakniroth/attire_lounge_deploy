import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';

const SectionIndicator = ({ sections, activeSection, scrollToSection, isMenuOpen }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartY, setDragStartY] = useState(0);
    const [activeSectionStart, setActiveSectionStart] = useState(activeSection);

    // The marker follows the scroll position continuously instead of snapping
    // once per section, so it keeps moving while you read inside a section.
    // A motion value keeps this off React's render path.
    const pillProgress = useMotionValue(0);
    const pillTop = useTransform(pillProgress, (value) => `${Math.min(100, Math.max(0, value)) * 100}%`);

    // Hooks must run before any early return. Hidden on the hero so that
    // section stays clean.
    const isHidden = isMenuOpen || activeSection === 0;

    useEffect(() => {
        const update = () => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            pillProgress.set(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
        };

        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);

        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, [pillProgress]);

    const handleDragStart = (e) => {
        setIsDragging(true);
        setDragStartY(e.clientY);
        setActiveSectionStart(activeSection);
    };

    const handleDragMove = (e) => {
        if (!isDragging) return;

        const container = e.currentTarget.parentElement;
        if (!container) return;

        const containerRect = container.getBoundingClientRect();
        const containerHeight = containerRect.height;
        const deltaY = e.clientY - dragStartY;

        // Calculate progress based on drag movement
        const progress = Math.max(0, Math.min(1, (activeSectionStart / (sections.length - 1)) + (deltaY / containerHeight)));

        // Follow the pointer while dragging, rather than waiting for the scroll
        // to catch up with the section we just jumped to.
        pillProgress.set(progress);

        const newActiveSection = Math.round(progress * (sections.length - 1));
        if (newActiveSection !== activeSection) {
            scrollToSection(newActiveSection);
        }
    };

    const handleDragEnd = () => {
        setIsDragging(false);
    };

    return (
        <div
            className={`hidden md:flex fixed right-8 top-1/2 -translate-y-1/2 z-40 h-[25vh] flex-col items-center justify-center transition-opacity duration-300 ease-out ${isHidden ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
            aria-hidden={isHidden}
        >
            {/* Glass Track */}
            <div
                className="relative w-[1px] h-full bg-white/10 backdrop-blur-sm rounded-full overflow-visible border-0"
                onMouseDown={handleDragStart}
                onMouseMove={handleDragMove}
                onMouseUp={handleDragEnd}
                onMouseLeave={handleDragEnd}
                onTouchStart={(e) => handleDragStart(e.touches[0])}
                onTouchMove={(e) => handleDragMove(e.touches[0])}
                onTouchEnd={handleDragEnd}
                onTouchCancel={handleDragEnd}
                style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
            >
                {/* Active Indicator Pill */}
                <motion.div
                    className={`absolute left-[-0.5px] h-[10%] w-0.5 -translate-y-1/2 rounded-full bg-attire-accent shadow-[0_0_10px_rgba(212,168,76,0.8)] ${isDragging ? 'animate-pulse' : ''}`}
                    style={{ top: pillTop }}
                />
            </div>

            {/* Clickable Overlay & Labels */}
            <div className="absolute inset-0 flex flex-col justify-between h-full w-6 -left-3">
                {sections.map((section, index) => (
                    <div
                        key={index}
                        className="relative flex-1 flex items-center justify-center group cursor-pointer"
                        onClick={() => scrollToSection(index)}
                    >
                        {/* Invisible Hit Area */}
                        <div className="absolute inset-0 w-full h-full" />

                        {/* Label Tooltip */}
                        <div className="absolute right-8 opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:-translate-x-2 pointer-events-none">
                            <span className="px-3 py-1.5 bg-[#faf8f3]/92 backdrop-blur-md border border-[#0d3542]/15 text-[#0d3542] text-xs font-medium rounded-lg whitespace-nowrap shadow-xl">
                                {section}
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default SectionIndicator;