import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import minioBaseUrl from '../../config.js';
import OptimizedImage from '../common/OptimizedImage.jsx';
import SEO from '../common/SEO';

const FALLBACK = 'https://images.unsplash.com/photo-1594932224030-940af6602380?q=80&w=2000';

const actionClass =
    'border border-[#0d3542]/80 px-[20px] py-[10px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px';

/**
 * One act of the show: a heading on a hairline, then the walk photographed in a
 * horizontal rail. The rail is a native scroller with snap points, so a finger
 * flicks it with the momentum it expects; a mouse drags it; the two chevrons
 * nudge it a card at a time. The show's own words are kept verbatim.
 */
const ActSection = ({ label, title, body, images }) => {
    const railRef = useRef(null);
    const [dragging, setDragging] = useState(false);
    // Where the pointer was when the drag began, and how far the rail had
    // already scrolled, so the rail tracks the cursor exactly.
    const drag = useRef(null);
    const glide = useRef(0);

    /**
     * Mouse drag scrolls the rail. Touch and pen do not come through here: the
     * browser already pans those natively, and taking that over would cost the
     * momentum a finger expects.
     */
    const onPointerDown = (event) => {
        const rail = railRef.current;
        if (!rail || event.pointerType !== 'mouse' || event.button !== 0) return;
        cancelAnimationFrame(glide.current);
        drag.current = { startX: event.clientX, startLeft: rail.scrollLeft, velocity: 0, lastLeft: rail.scrollLeft, lastTime: performance.now() };
        setDragging(true);
        try {
            rail.setPointerCapture(event.pointerId);
        } catch (error) {
            // Capture is a nicety; the drag still tracks without it.
        }
    };

    const onPointerMove = (event) => {
        const rail = railRef.current;
        if (!rail || !drag.current) return;

        const next = drag.current.startLeft - (event.clientX - drag.current.startX);
        const now = performance.now();
        const dt = Math.max(1, now - drag.current.lastTime);
        // Smoothed so one jittery event cannot fling the rail.
        drag.current.velocity = drag.current.velocity * 0.8 + ((next - drag.current.lastLeft) / dt) * 0.2;
        drag.current.lastLeft = next;
        drag.current.lastTime = now;

        rail.scrollLeft = next;
    };

    const endDrag = (event) => {
        const rail = railRef.current;
        if (!rail || !drag.current) return;

        const carried = drag.current.velocity;
        drag.current = null;
        try {
            rail.releasePointerCapture(event.pointerId);
        } catch (error) {
            // Nothing to release.
        }

        const reduceMotion =
            typeof window !== 'undefined' &&
            window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Let go at speed and the rail coasts, slowing as it goes, then the
        // snap comes back on and settles it onto a card.
        if (reduceMotion || Math.abs(carried) < 0.12) {
            setDragging(false);
            return;
        }

        let speed = carried * 16; // pixels a frame
        let last = performance.now();

        const coast = (now) => {
            const current = railRef.current;
            if (!current) return;

            const elapsed = Math.min(48, now - last) / 16;
            last = now;

            const before = current.scrollLeft;
            current.scrollLeft = before + speed * elapsed;
            speed *= Math.pow(0.95, elapsed);

            // Stop once it is crawling, or once the rail has run out at either end.
            if (Math.abs(speed) > 0.25 && current.scrollLeft !== before) {
                glide.current = requestAnimationFrame(coast);
            } else {
                setDragging(false);
            }
        };

        glide.current = requestAnimationFrame(coast);
    };

    const nudge = (direction) => {
        const rail = railRef.current;
        if (!rail) return;
        cancelAnimationFrame(glide.current);
        setDragging(false);
        const card = rail.firstElementChild;
        const step = card ? card.getBoundingClientRect().width + 20 : rail.clientWidth * 0.8;
        rail.scrollBy({ left: direction * step, behavior: 'smooth' });
    };

    return (
        <section className="mx-auto max-w-[1400px] px-6 pt-[clamp(64px,8vw,124px)] md:px-10">
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 border-b border-[#0d3542]/12 pb-5">
                <div>
                    <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#8b6b4d]">{label}</p>
                    <h2 className="mt-3 max-w-[24ch] font-serif text-[clamp(28px,3.4vw,46px)] leading-[1.08] tracking-[-0.01em] text-[#0d3542]">
                        {title}
                    </h2>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => nudge(-1)}
                        aria-label={`Back through ${label}`}
                        className="flex h-10 w-10 items-center justify-center border border-[#0d3542]/25 text-[#0d3542] transition-colors duration-300 hover:border-[#0d3542] hover:bg-[#0d3542] hover:text-[#faf8f3]"
                    >
                        <ChevronLeft size={16} strokeWidth={1.6} />
                    </button>
                    <button
                        type="button"
                        onClick={() => nudge(1)}
                        aria-label={`Forward through ${label}`}
                        className="flex h-10 w-10 items-center justify-center border border-[#0d3542]/25 text-[#0d3542] transition-colors duration-300 hover:border-[#0d3542] hover:bg-[#0d3542] hover:text-[#faf8f3]"
                    >
                        <ChevronRight size={16} strokeWidth={1.6} />
                    </button>
                </div>
            </div>

            <p className="mt-6 max-w-[64ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">{body}</p>

            <div
                ref={railRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onPointerLeave={endDrag}
                onDragStart={(event) => event.preventDefault()}
                // Snapping and dragging fight each other, so the snap is lifted
                // while the pointer is down and returns on release to settle the
                // rail back onto a card.
                style={{ scrollSnapType: dragging ? 'none' : undefined }}
                className={`-mx-6 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-2 scrollbar-hide md:mx-0 md:px-0 ${
                    dragging ? 'cursor-grabbing select-none' : 'cursor-grab'
                }`}
            >
                {images.map((src, i) => (
                    <div
                        key={src}
                        className="w-[62vw] shrink-0 snap-start sm:w-[42vw] lg:w-[300px] xl:w-[336px]"
                    >
                        <div className="aspect-[3/4] overflow-hidden bg-[#efece5]">
                            <OptimizedImage
                                src={src}
                                fallback={FALLBACK}
                                alt={`${label}, walk ${i + 1}`}
                                containerClassName="h-full w-full"
                                className="h-full w-full object-cover"
                                draggable={false}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};

const FashionShowPage = () => {
    const act1Images = useMemo(
        () => Array.from({ length: 11 }, (_, i) => `${minioBaseUrl}/uploads/WALK_1/walk1_${i + 1}.webp`),
        []
    );
    const act2Images = useMemo(
        () => Array.from({ length: 11 }, (_, i) => `${minioBaseUrl}/uploads/WALK_2/walk2_${i + 1}.webp`),
        []
    );

    const heroImage =
        'https://images.prestigeonline.com/wp-content/uploads/sites/9/2026/02/02140813/Z629270-1353x900.jpg';

    return (
        <div className="min-h-[100dvh] bg-[#faf8f3] text-[#0d3542] selection:bg-[#0d3542] selection:text-[#faf8f3]">
            <SEO
                title="Sartorial Manifesto | Attire Lounge"
                description="Vol. 01, the inaugural showcase. Rosewood Phnom Penh, February 2025, 68 guests, in two acts."
            />

            <header className="mx-auto max-w-[1400px] px-6 pt-9 md:px-10 md:pt-[132px]">
                <Link
                    to="/lookbook"
                    className="text-[11px] uppercase tracking-[0.2em] text-[#8b6b4d] transition-colors hover:text-[#0d3542]"
                >
                    The lookbook
                </Link>

                <p className="mt-4 text-[10.5px] uppercase tracking-[0.18em] text-[#8b6b4d]">
                    Vol. 01 &bull; The Inaugural Showcase
                </p>

                <h1 className="mt-3 max-w-[22ch] font-serif text-[clamp(30px,4vw,52px)] leading-[1.1] tracking-[-0.01em] text-[#0d3542]">
                    Sartorial <span className="text-[#c47f08]">Manifesto</span>
                </h1>

                <p className="mt-3 text-[12px] uppercase tracking-[0.16em] text-[#35505a]/85">
                    Rosewood PP &middot; 68 Guests &middot; Feb 2025
                </p>
            </header>

            {/* Full-bleed, and no type over it: the photograph is the statement. */}
            <div className="mt-10 w-full overflow-hidden bg-[#efece5] md:mt-14">
                <div className="aspect-[16/10] w-full md:aspect-[21/9]">
                    <OptimizedImage
                        src={heroImage}
                        fallback={FALLBACK}
                        alt="Attire Lounge Official's first curated gentlemen's fashion showcase"
                        containerClassName="h-full w-full"
                        className="h-full w-full object-cover"
                        draggable={false}
                    />
                </div>
            </div>

            <ActSection
                label="Act I"
                title="Shades of Elegance"
                body="Formal elegance for gentlemen has typically been confined to the safety of black or midnight blue. Through ACT I, we chose to show you that gentlemen&rsquo;s wardrobes can be as vibrant as their ambitions. We wanted to showcase how soft-textured accessories and subtle color hues can elevate formal, elegant attire for Cambodian gentlemen."
                images={act1Images}
            />

            <ActSection
                label="Act II"
                title="Street Sartorial"
                body="The word &lsquo;sartorial&rsquo; traditionally refers to refined, elegant menswear. We placed &lsquo;street&rsquo; before it because elegance should have room to bend. It should allow space for self-expression, mixing and matching, whether it&rsquo;s a quality piece from Attire Lounge Official, something thrifted, or even something borrowed from your family&rsquo;s closet."
                images={act2Images}
            />

            <section className="mt-[clamp(72px,9vw,140px)] bg-[#0d3542] py-[clamp(64px,8vw,124px)] text-[#faf8f3]">
                <div className="mx-auto max-w-[1400px] px-6 md:px-10">
                    <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
                        <div className="lg:col-span-7">
                            <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#f5a81c]">
                                Featured In
                            </p>
                            <blockquote className="mt-6 max-w-[26ch] font-serif text-[clamp(24px,3vw,40px)] leading-[1.2] tracking-[-0.01em]">
                                &ldquo;Fit, edit, and courage converge to inspire{' '}
                                <span className="text-[#f5a81c]">new possibilities</span>.&rdquo;
                            </blockquote>

                            <a
                                href="https://www.prestigeonline.com/kh/cambodia/attire-lounge-official-hosts-first-curated-gentlemens-fashion-showcase/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-9 inline-flex items-center gap-3 border border-[#faf8f3]/35 px-[20px] py-[11px] text-[10.5px] uppercase tracking-[0.18em] text-[#faf8f3] transition-colors duration-300 hover:border-[#faf8f3] hover:bg-[#faf8f3] hover:text-[#0d3542]"
                            >
                                View Full Article
                                <ArrowUpRight size={13} strokeWidth={1.6} />
                            </a>
                            <p className="mt-3 text-[10.5px] uppercase tracking-[0.18em] text-[#faf8f3]/60">
                                Press Release &middot; Prestige
                            </p>
                        </div>

                        <div className="lg:col-span-4 lg:col-start-9">
                            <dl className="text-[13.5px] font-light text-[#faf8f3]/85">
                                {[
                                    ['Venue', 'Rosewood PP'],
                                    ['Guests', '68 Guests'],
                                    ['Month', 'Feb 2025'],
                                    ['Acts', 'Act I & II'],
                                ].map(([label, value], i) => (
                                    <div
                                        key={label}
                                        className={`flex items-baseline justify-between gap-6 py-3 ${
                                            i ? 'border-t border-[#faf8f3]/15' : ''
                                        }`}
                                    >
                                        <dt className="text-[10.5px] uppercase tracking-[0.16em] text-[#faf8f3]/60">
                                            {label}
                                        </dt>
                                        <dd className="text-right">{value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-[1400px] px-6 py-[clamp(64px,8vw,124px)] md:px-10">
                <div className="border-t border-[#0d3542]/12 pt-10">
                    <h2 className="max-w-[24ch] font-serif text-[clamp(26px,3.2vw,42px)] leading-[1.12] tracking-[-0.01em] text-[#0d3542]">
                        Define Your <span className="text-[#c47f08]">Own</span> Standard
                    </h2>
                    <p className="mt-4 max-w-[56ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                        Experience the pinnacle of styling excellence. Join us for a private consultation in our
                        Phnom Penh atelier.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-4">
                        <Link to="/contact" className={actionClass}>
                            Book Now
                        </Link>
                        <span className="text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85">
                            Consultation
                        </span>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default FashionShowPage;