import React, { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import minioBaseUrl from '../../config.js';
import OptimizedImage from '../common/OptimizedImage.jsx';
import SEO from '../common/SEO';

const FALLBACK = 'https://images.unsplash.com/photo-1594932224030-940af6602380?q=80&w=2000';

const actionClass =
    'border border-[#0d3542]/80 px-[20px] py-[10px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px';

const linkActionClass =
    'text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85 underline decoration-[#0d3542]/25 underline-offset-4 transition-colors hover:text-[#0d3542]';

/**
 * One act of the show: a heading on a hairline, then the walk photographed in
 * a horizontal rail. The rail is native scroll with snap points, so a phone
 * flick and a trackpad behave the same; the two buttons only nudge it.
 */
const ActSection = ({ label, title, body, images }) => {
    const railRef = useRef(null);

    const nudge = (direction) => {
        const rail = railRef.current;
        if (!rail) return;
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

            <p className="mt-6 max-w-[58ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">{body}</p>

            <div
                ref={railRef}
                className="-mx-6 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-2 scrollbar-hide md:mx-0 md:px-0"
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
                                alt={`${label}, look ${i + 1}`}
                                containerClassName="h-full w-full"
                                className="h-full w-full object-cover"
                            />
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};

const FashionShowPage = () => {
    const actOneImages = useMemo(
        () => Array.from({ length: 11 }, (_, i) => `${minioBaseUrl}/uploads/WALK_1/walk1_${i + 1}.webp`),
        []
    );
    const actTwoImages = useMemo(
        () => Array.from({ length: 11 }, (_, i) => `${minioBaseUrl}/uploads/WALK_2/walk2_${i + 1}.webp`),
        []
    );

    const heroImage =
        'https://images.prestigeonline.com/wp-content/uploads/sites/9/2026/02/02140813/Z629270-1353x900.jpg';

    return (
        <div className="min-h-[100dvh] bg-[#faf8f3] text-[#0d3542] selection:bg-[#0d3542] selection:text-[#faf8f3]">
            <SEO
                title="The first show | Attire Lounge"
                description="Two acts at the Rosewood Phnom Penh, February 2025. The clothes, the cast and the room, photographed."
            />

            <header className="mx-auto max-w-[1400px] px-6 pt-9 md:px-10 md:pt-[132px]">
                <Link
                    to="/lookbook"
                    className="text-[11px] uppercase tracking-[0.2em] text-[#8b6b4d] transition-colors hover:text-[#0d3542]"
                >
                    The lookbook
                </Link>

                <h1 className="mt-4 max-w-[22ch] font-serif text-[clamp(30px,4vw,52px)] leading-[1.1] tracking-[-0.01em] text-[#0d3542]">
                    Sartorial <span className="text-[#c47f08]">manifesto</span>
                </h1>

                <p className="mt-4 max-w-[56ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                    The house&rsquo;s first show, in two acts. Formal cloth taken out of black, then street tailoring
                    put back together by hand.
                </p>

                <p className="mt-3 text-[12px] uppercase tracking-[0.16em] text-[#35505a]/85">
                    Rosewood Phnom Penh &middot; February 2025 &middot; 68 guests
                </p>
            </header>

            {/* Full-bleed, and no type over it: the photograph is the statement. */}
            <div className="mt-10 w-full overflow-hidden bg-[#efece5] md:mt-14">
                <div className="aspect-[16/10] w-full md:aspect-[21/9]">
                    <OptimizedImage
                        src={heroImage}
                        fallback={FALLBACK}
                        alt="The Attire Lounge show at the Rosewood Phnom Penh"
                        containerClassName="h-full w-full"
                        className="h-full w-full object-cover"
                    />
                </div>
            </div>

            <ActSection
                label="Act one"
                title="Shades of elegance"
                body="Formal wear for gentlemen usually stops at black or midnight blue. The first act went the other way: soft textures and quiet colour, cut for men who do not dress to disappear."
                images={actOneImages}
            />

            <ActSection
                label="Act two"
                title="Street sartorial"
                body="Sartorial is a word for refined tailoring. Street goes in front of it because elegance has to bend: a piece from the house, something thrifted, something borrowed from a family closet."
                images={actTwoImages}
            />

            <section className="mt-[clamp(72px,9vw,140px)] bg-[#0d3542] py-[clamp(64px,8vw,124px)] text-[#faf8f3]">
                <div className="mx-auto max-w-[1400px] px-6 md:px-10">
                    <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
                        <div className="lg:col-span-7">
                            <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#f5a81c]">
                                Featured in Prestige
                            </p>
                            <blockquote className="mt-6 max-w-[26ch] font-serif text-[clamp(24px,3vw,40px)] leading-[1.2] tracking-[-0.01em]">
                                &ldquo;Fit, edit and courage converge to inspire{' '}
                                <span className="text-[#f5a81c]">new possibilities</span>.&rdquo;
                            </blockquote>
                            <a
                                href="https://www.prestigeonline.com/kh/cambodia/attire-lounge-official-hosts-first-curated-gentlemens-fashion-showcase/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-9 inline-flex items-center gap-3 border border-[#faf8f3]/35 px-[20px] py-[11px] text-[10.5px] uppercase tracking-[0.18em] text-[#faf8f3] transition-colors duration-300 hover:border-[#faf8f3] hover:bg-[#faf8f3] hover:text-[#0d3542]"
                            >
                                Read the article
                                <ArrowUpRight size={13} strokeWidth={1.6} />
                            </a>
                        </div>

                        <div className="lg:col-span-4 lg:col-start-9">
                            <dl className="text-[13.5px] font-light text-[#faf8f3]/85">
                                {[
                                    ['Venue', 'Rosewood Phnom Penh'],
                                    ['Month', 'February 2025'],
                                    ['Guests', '68'],
                                    ['Acts', 'Two'],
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
                    <h2 className="max-w-[26ch] font-serif text-[clamp(26px,3.2vw,42px)] leading-[1.12] tracking-[-0.01em] text-[#0d3542]">
                        The pieces from the show are in the atelier.
                    </h2>
                    <div className="mt-8 flex flex-wrap items-center gap-4">
                        <Link to="/contact" className={actionClass}>
                            Book an appointment
                        </Link>
                        <Link to="/lookbook" className={linkActionClass}>
                            Browse the lookbook
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default FashionShowPage;