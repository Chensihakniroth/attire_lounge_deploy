import React, { useState } from 'react';
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';

/* Section rail. A hairline on the paper ground with a bronze marker, not a
   glowing pill: the storefront is light now, so a white track is invisible and
   a glow reads as dashboard UI. Progress comes from framer's useScroll, which
   keeps it on a motion value instead of re-rendering per scroll frame. */
const SectionIndicator = ({ sections, activeSection, scrollToSection, isMenuOpen }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartY, setDragStartY] = useState(0);
    const [activeSectionStart, setActiveSectionStart] = useState(activeSection);
    const [pendingIndex, setPendingIndex] = useState(null);

    const { scrollYProgress } = useScroll();
    const progress = useMotionValue(0);

    useMotionValueEvent(scrollYProgress, 'change', (value) => {
        if (!isDragging) progress.set(value);
    });

    const pillTop = useTransform(progress, (value) => `${Math.min(100, Math.max(0, value)) * 100}%`);

    // Hooks run before any early return. Hidden on the hero so that section
    // stays clean.
    const isHidden = isMenuOpen || activeSection === 0;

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

        const next = Math.max(0, Math.min(1, (activeSectionStart / (sections.length - 1)) + (deltaY / containerHeight)));

        // Follow the pointer while dragging, then commit on release.
        progress.set(next);
        setPendingIndex(Math.round(next * (sections.length - 1)));
    };

    const handleDragEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);
        if (pendingIndex !== null && pendingIndex !== activeSection) {
            scrollToSection(pendingIndex);
        }
        setPendingIndex(null);
    };

    return (
        <div
            className={`hidden md:flex fixed right-8 top-1/2 -translate-y-1/2 z-40 h-[25vh] flex-col items-center justify-center transition-opacity duration-300 ease-out ${isHidden ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
            aria-hidden={isHidden}
        >
            <div
                className="relative h-full w-px bg-[#0d3542]/15 overflow-visible"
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
                <motion.div
                    className="absolute -left-px h-[10%] w-[2px] -translate-y-1/2 bg-[#8b6b4d]"
                    style={{ top: pillTop }}
                />
            </div>

            <div className="absolute inset-0 flex flex-col justify-between h-full w-6 -left-3">
                {sections.map((section, index) => (
                    <div
                        key={index}
                        className="relative flex-1 flex items-center justify-center group cursor-pointer"
                        onClick={() => scrollToSection(index)}
                    >
                        <div className="absolute inset-0 w-full h-full" />

                        <div className="absolute right-8 opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:-translate-x-2 pointer-events-none">
                            <span className="whitespace-nowrap border border-[#0d3542]/12 bg-[#faf8f3] px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#0d3542]">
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