// resources/js/components/pages/HomePage.tsx
// Storefront home page. Layout follows docs/design/ui-draft/storefront.html:
// natural scroll, hairline rules, one message per section, serif display type.
// Sections keep their original content and imagery; only the composition changed.
import React, { useState, useCallback, forwardRef, memo, useRef, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Footer from '../layouts/Footer.jsx';
import { Link, useLocation } from 'react-router-dom';
import SectionIndicator from './SectionIndicator.jsx';
import FashionShow from '../sections/FashionShow.jsx';
import OptimizedImage from '../common/OptimizedImage.jsx';
import SEO from '../common/SEO';
import Navigation from '../layouts/Navigation.jsx';
import minioBaseUrl from '../../config.js';
import api from '../../api';

interface Tip {
  title: string;
  image: string;
  link: string;
  description: string;
}

interface ServiceEntry {
  name: string;
  description: string;
  meta?: string;
}

interface HomePageData {
  services: ServiceEntry[];
  tipsAndTricks: Tip[];
}

// --- Copy and content -------------------------------------------------------

// The house palette, in code: every drawn mark reaches for these.
const INK = '#0d3542';
// Gold is the brand's own --attire-gold (#f5a81c, hsl 38 92% 54%); on paper
// it only reaches 1.9:1, so the same hue is deepened for light grounds.
const GOLD = '#f5a81c';
const GOLD_MID = '#f0b04a';
const GOLD_LIGHT = '#f2cd8c';
const GOLD_DEEP = '#c47f08';

const homePageData: HomePageData = {
  services: [
    {
      name: 'Milan-certified styling',
      description: 'A stylist builds the look around you.',
      meta: 'Complimentary',
    },
    {
      name: 'The perfect fit',
      description: 'Sizing, and alterations in house.',
      meta: 'In house',
    },
    {
      name: 'A slower appointment',
      description: 'A quiet room, and time to decide.',
      meta: 'By request',
    },
  ],
  tipsAndTricks: [
    {
      title: '3 Ways to Style a Black Jacket',
      image: `${minioBaseUrl}/uploads/asset/vid1.jpg`,
      link: 'https://www.instagram.com/p/DAM3OG6yKnL/',
      description: 'Three ways to style a black jacket, filmed in the house.',
    },
    {
      title: '3 Ways to Style a Double-Breasted Jacket',
      image: `${minioBaseUrl}/uploads/asset/vid2.jpg`,
      link: 'https://www.instagram.com/p/DByeCz0Sz4Q/',
      description: 'The double-breasted jacket, worn three ways.',
    },
    {
      title: '3 Ways to Style a Dark Green Jacket',
      image: `${minioBaseUrl}/uploads/asset/vid3.jpg`,
      link: 'https://www.instagram.com/p/DAyD5N7Sw7Z/',
      description: 'A checked blazer, restyled for the week.',
    },
  ],
};

// Each tier is a step darker in bronze, so the ladder reads without a sentence.
const clubTiers = [
  { spend: '$500 to $1,000', discount: '8', chip: GOLD_LIGHT },
  { spend: '$1,001 to $1,500', discount: '10', chip: GOLD_MID },
  { spend: '$1,500 and above', discount: '15', chip: GOLD },
];

// --- Shared primitives ------------------------------------------------------

/** Fade and rise on first entry. Collapses to static under reduced motion. */
const Reveal = ({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) => {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
    >
      {children}
    </motion.div>
  );
};

const Micro = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <span className={`text-[10px] font-medium uppercase tracking-[0.22em] ${className}`}>{children}</span>
);

const TextLink = ({ to, children, tone = 'ink' }: { to: string; children: React.ReactNode; tone?: 'ink' | 'light' }) => (
  <Link
    to={to}
    className={
      tone === 'light'
        ? "group inline-flex items-center gap-2.5 border-b border-white/30 pb-1 text-[10.5px] font-medium uppercase tracking-[0.19em] text-white/90 transition-colors duration-300 hover:border-[#c9a683] hover:text-white"
        : "group inline-flex items-center gap-2.5 border-b border-[#0d3542]/18 pb-1 text-[10.5px] font-medium uppercase tracking-[0.19em] text-[#0d3542]/85 transition-colors duration-300 hover:border-[#8b6b4d] hover:text-[#0d3542]"
    }
  >
    {children}
    <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-1" />
  </Link>
);

// --- Drawn colour -----------------------------------------------------------
// The palette as marks rather than sentences. Everything here is decorative:
// aria-hidden, no labels, no letters. Colour is the content.

/** Concentric bronze rings for the navy band: colour that needs no caption. */
const FabricArc = () => (
  <svg
    className="pointer-events-none absolute right-[-190px] top-1/2 h-[300px] w-[300px] -translate-y-1/2 opacity-50 sm:right-[-150px] sm:h-[400px] sm:w-[400px] md:right-[-80px] md:h-[540px] md:w-[540px] md:opacity-100"
    viewBox="0 0 540 540"
    aria-hidden="true"
  >
    <circle cx="270" cy="270" r="268" fill="none" stroke={GOLD} strokeOpacity="0.55" />
    <circle cx="270" cy="270" r="204" fill="none" stroke={GOLD_MID} strokeOpacity="0.34" />
    <circle cx="270" cy="270" r="140" fill="none" stroke={GOLD_LIGHT} strokeOpacity="0.24" />
    <circle cx="270" cy="270" r="76" fill="none" stroke={GOLD_LIGHT} strokeOpacity="0.16" />
    <rect x="262" y="2" width="16" height="16" fill={GOLD} fillOpacity="0.75" />
  </svg>
);

/** One hairline arc bleeding off a cream edge. Paper needs a little linework. */
const PaperArc = ({ side = 'right', className = '' }: { side?: 'left' | 'right'; className?: string }) => (
  <svg
    className={`pointer-events-none absolute top-1/2 hidden -translate-y-1/2 lg:block lg:h-[460px] lg:w-[460px] ${
      side === 'right' ? 'lg:-right-[150px]' : 'lg:-left-[150px]'
    } ${className}`}
    viewBox="0 0 460 460"
    aria-hidden="true"
  >
    <circle cx="230" cy="230" r="228" fill="none" stroke={GOLD_DEEP} strokeOpacity="0.16" />
    <circle cx="230" cy="230" r="170" fill="none" stroke={GOLD_DEEP} strokeOpacity="0.1" />
    <circle cx="230" cy="230" r="112" fill="none" stroke={GOLD_DEEP} strokeOpacity="0.07" />
  </svg>
);

/** A navy spine on the section edge, the house name set along it. */
const NavySpine = ({ className = '' }: { className?: string }) => (
  <div
    className={`pointer-events-none absolute top-0 hidden h-full w-[58px] bg-[#0d3542] lg:block ${className}`}
    aria-hidden="true"
  >
    <span
      className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 rotate-180 items-center gap-4 whitespace-nowrap text-[9.5px] uppercase tracking-[0.4em] text-[#f5a81c]/85"
      style={{ writingMode: 'vertical-rl' }}
    >
      Attire Lounge
      <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
        <path d="M4 0.6L7.4 4 4 7.4 0.6 4z" fill="none" stroke="#f5a81c" strokeWidth="1" />
      </svg>
      Phnom Penh
    </span>
  </div>
);

/** A navy plate in the corner of a panel, gold hairline inset: the house stamp. */
const NavyCorner = ({ className = '' }: { className?: string }) => (
  <svg
    className={`pointer-events-none absolute h-[clamp(48px,4.4vw,64px)] w-[clamp(48px,4.4vw,64px)] ${className}`}
    viewBox="0 0 64 64"
    aria-hidden="true"
  >
    <rect width="64" height="64" fill={INK} />
    <rect x="8.5" y="8.5" width="47" height="47" fill="none" stroke={GOLD} strokeOpacity="0.55" />
    <path d="M32 25l5 7-5 7-5-7z" fill="none" stroke={GOLD} strokeWidth="1.1" />
  </svg>
);

/** Crop marks: two hairlines meeting at a corner. */
const CornerMark = ({ className = '' }: { className?: string }) => (
  <svg
    className={`pointer-events-none absolute ${className}`}
    width="76"
    height="76"
    viewBox="0 0 76 76"
    fill="none"
    aria-hidden="true"
  >
    <path d="M75 1v44M75 1H31" stroke={GOLD_DEEP} strokeWidth="1" strokeOpacity="0.5" />
  </svg>
);

/** A small gold lozenge where caps on their own read bare. */
const SectionMark = ({ className = '' }: { className?: string }) => (
  <svg className={`block ${className}`} width="52" height="10" viewBox="0 0 52 10" aria-hidden="true">
    <path d="M0 5h18M34 5h18" stroke={GOLD_DEEP} strokeWidth="1" strokeOpacity="0.85" />
    <path d="M26 1l3.6 4L26 9l-3.6-4z" fill="none" stroke={GOLD_DEEP} strokeWidth="1" />
    <circle cx="26" cy="5" r="1.2" fill={GOLD_DEEP} />
  </svg>
);

// --- Sections ---------------------------------------------------------------

/** Hero: campaign film full bleed, copy anchored bottom left, one primary CTA
 *  and one text link. No logo block, no scroll cue. */
const HeroSection = memo(forwardRef<HTMLElement>((_props, ref) => {
  const reduce = useReducedMotion();

  return (
    <section ref={ref} className="relative isolate overflow-hidden bg-[#16171a] h-[clamp(520px,52vw,760px)]">
      <video
        autoPlay={!reduce}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        poster={`${minioBaseUrl}/uploads/collections/default/hvn1.jpg?v=new`}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: 'center 55%' }}
      >
        <source src="https://bucket-production-4ca0.up.railway.app/product-assets/uploads/asset/ALII.webm" type="video/webm" />
      </video>

      {/* Draft scrim: deepest at the floor where the copy sits. */}
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(8,9,11,0.86)_0%,rgba(8,9,11,0.45)_42%,rgba(8,9,11,0.18)_72%,rgba(8,9,11,0.34)_100%)]" />

      <div className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-end px-6 pb-[clamp(40px,6vw,84px)] md:px-10">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
        >
          <h1 className="max-w-[18ch] font-serif text-[clamp(37px,5.6vw,73px)] font-normal leading-[1.07] tracking-[-0.011em] text-white [text-wrap:balance]">
            A Styling House for <span className="text-[#f5a81c]">Every Occasion.</span>
          </h1>
          <p className="mt-[22px] max-w-[46ch] text-[16.5px] font-light leading-[1.65] text-white/80">
            Right for the occasion, and for the ordinary day.
          </p>
          <div className="mt-[34px] flex flex-wrap items-center gap-x-8 gap-y-5">
            <Link
              to="/contact"
              className="inline-flex items-center justify-center whitespace-nowrap border border-[#faf8f3] bg-[#faf8f3] px-[34px] py-[16px] text-[10.5px] font-medium uppercase tracking-[0.19em] text-[#0d3542] transition-colors duration-300 hover:border-white/55 hover:bg-transparent hover:text-white active:translate-y-px"
            >
              Book an appointment
            </Link>
            <TextLink to="/collections" tone="light">Browse the collection</TextLink>
          </div>
        </motion.div>
      </div>
    </section>
  );
}));
HeroSection.displayName = 'HeroSection';

/** One message, stacked: headline then body over 62ch. No split header. */
const StatementSection = memo(forwardRef<HTMLElement>((_props, ref) => (
  <section ref={ref} className="relative overflow-hidden bg-[#faf8f3] py-20 md:py-28">
    <PaperArc side="right" />
    <NavySpine className="right-0" />
    <div className="relative mx-auto max-w-[1400px] px-6 md:px-10">
      <Reveal>
        <h2 className="max-w-[22ch] font-serif text-[clamp(31px,4vw,53px)] leading-[1.12] text-[#0d3542]">
          Ready-to-wear, cut for <span className="text-[#c47f08]">the life you actually lead</span>.
        </h2>
        <p className="mt-6 max-w-[62ch] text-[16.5px] font-light leading-[1.75] text-[#35505a]/85">
          Office, Groom, Havana. One wardrobe across the week.
        </p>
      </Reveal>
    </div>
  </section>
)));
StatementSection.displayName = 'StatementSection';

/** Navy pause between the runway and the service band. Draft's manifesto
 *  block, kept as a house line: no attribution invented for it. */
const HouseStatement = memo(() => (
  <section className="relative overflow-hidden bg-[#0d3542] py-[clamp(64px,7vw,104px)]">
    <FabricArc />
    <div className="relative mx-auto max-w-[1400px] px-6 md:px-10">
      <Reveal>
        <p className="mx-auto max-w-[26ch] text-center font-serif text-[clamp(25px,3.4vw,46px)] leading-[1.32] tracking-[-0.004em] text-[#f4f1ec]">
          We help you build a wardrobe <span className="text-[#f5a81c]">that stays with you</span>.
        </p>
      </Reveal>
    </div>
  </section>
));
HouseStatement.displayName = 'HouseStatement';

const CollectionsSection = memo(forwardRef<HTMLElement>((_props, ref) => {
  const tiles = [
    {
      to: '/collections',
      image: `${minioBaseUrl}/uploads/collections/default/hvn1.jpg?v=new`,
      alt: 'Havana collection',
      title: 'The collections',
      copy: 'Four seasonal lines, stocked in three fits and cut for a tropical year.',
      cta: 'Shop collections',
      span: 'lg:col-span-7',
    },
    {
      to: '/lookbook',
      image: `${minioBaseUrl}/uploads/collections/default/of1.jpg?v=new`,
      alt: 'Office collection',
      title: 'The lookbook',
      copy: 'How the pieces are actually worn, photographed in the house and on the street.',
      cta: 'Open the lookbook',
      span: 'lg:col-span-5',
    },
  ];

  return (
    <section ref={ref} className="bg-[#faf8f3] pb-20 md:pb-28">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <div className="grid gap-6 lg:grid-cols-12">
          {tiles.map((tile, i) => (
            <Reveal key={tile.title} delay={i * 0.08} className={tile.span}>
              <Link to={tile.to} className="group block">
                <div className="relative h-[clamp(320px,32vw,460px)] w-full overflow-hidden bg-[#f2ede4]">
                  <OptimizedImage
                    src={tile.image}
                    alt={tile.alt}
                    containerClassName="absolute inset-0 h-full w-full"
                    className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.03]"
                    loading={i === 0 ? 'eager' : 'lazy'}
                  />
                </div>
                <div className="pt-5">
                  <h3 className="font-serif text-[24px] leading-tight text-[#0d3542]">{tile.title}</h3>
                  <p className="mt-2 max-w-[42ch] text-[14px] font-light leading-[1.6] text-[#35505a]/85">{tile.copy}</p>
                  <span className="mt-4 inline-flex items-center gap-2 border-b border-[#0d3542]/15 pb-1 text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542]/80 transition-colors group-hover:border-[#8b6b4d] group-hover:text-[#8b6b4d]">
                    {tile.cta}
                    <ArrowRight size={12} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}));
CollectionsSection.displayName = 'CollectionsSection';

const ServicesSection = memo(forwardRef<HTMLElement, { services: ServiceEntry[] }>(
  ({ services }, ref) => (
    <section ref={ref} className="relative overflow-hidden bg-[#f2ede4] py-20 md:py-28">
      <CornerMark className="right-5 top-0 md:right-8" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-10">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-5">
            <div className="relative h-full min-h-[380px] w-full overflow-hidden bg-[#faf8f3]">
              <NavyCorner className="bottom-0 left-0" />
              <OptimizedImage
                src={`${minioBaseUrl}/uploads/collections/default/both.jpg?v=new`}
                alt="Inside the house"
                containerClassName="absolute inset-0 h-full w-full"
                className="h-full w-full object-cover"
                style={{ objectPosition: 'center' }}
                loading="lazy"
              />
            </div>
          </Reveal>

          <div className="lg:col-span-7">
            <Reveal>
              <SectionMark className="mb-7" />
              <h2 className="font-serif text-[clamp(29px,3.3vw,44px)] leading-[1.16] text-[#0d3542]">
                At your service
              </h2>
              <p className="mt-4 max-w-[52ch] text-[16.5px] font-light leading-[1.7] text-[#35505a]/85">
                Three things that come with every purchase.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <ul className="mt-10">
                {services.map((service) => (
                  <li
                    key={service.name}
                    className="grid grid-cols-1 items-baseline gap-2 border-t border-[#0d3542]/12 py-6 sm:grid-cols-[1fr_auto] sm:gap-8"
                  >
                    <div>
                      <h3 className="text-[16.5px] font-medium text-[#0d3542]">{service.name}</h3>
                      <p className="mt-2 max-w-[46ch] text-[15px] font-light leading-[1.65] text-[#35505a]/85">
                        {service.description}
                      </p>
                    </div>
                    {service.meta && (
                      <Micro className="text-[#7a5c40] sm:text-right">{service.meta}</Micro>
                    )}
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal delay={0.16}>
              <div className="mt-8">
                <TextLink to="/contact">Book an appointment</TextLink>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
));
ServicesSection.displayName = 'ServicesSection';

const ClubSection = memo(forwardRef<HTMLElement>((_props, ref) => (
  <section ref={ref} className="relative overflow-hidden bg-[#faf8f3] py-20 md:py-28">
    <CornerMark className="right-5 top-0 md:right-8" />
    <div className="relative mx-auto max-w-[1400px] px-6 md:px-10">
      <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <Reveal>
            <SectionMark className="mb-6" />
            <Micro className="text-[#8b6b4d]">The Attire Club</Micro>
            <h2 className="mt-5 max-w-[18ch] font-serif text-[clamp(29px,3.3vw,44px)] leading-[1.16] text-[#0d3542]">
              Privileged pricing, <span className="text-[#c47f08]">quietly applied</span>.
            </h2>
            <p className="mt-4 max-w-[48ch] text-[16.5px] font-light leading-[1.7] text-[#35505a]/85">
              Spend through the year. The card starts working.
            </p>
          </Reveal>

          <Reveal delay={0.1}>
            <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3">
              {clubTiers.map((tier) => (
                <li key={tier.spend}>
                  <div className="relative h-[clamp(64px,6vw,84px)] w-full">
                    <svg
                      className="absolute inset-0 h-full w-full"
                      viewBox="0 0 200 84"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <rect x="0.5" y="0.5" width="199" height="83" fill={tier.chip} stroke="rgba(13,53,66,0.2)" />
                    </svg>
                    <span
                      className="absolute inset-0 flex items-center justify-center font-serif text-[clamp(26px,2.6vw,34px)] tabular-nums text-[#0d3542]"
                    >
                      {tier.discount}
                      <span className="ml-0.5 text-[0.5em] leading-none">%</span>
                    </span>
                  </div>
                  <Micro className="mt-3 block text-[#7a5c40]">{tier.spend}</Micro>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div>
                <Micro className="text-[#0d3542]/85">Partner houses</Micro>
                <p className="mt-1.5 text-[14.5px] font-light leading-[1.6] text-[#35505a]/85">
                  10% at CUFFEINE, 8% at Kravat Bar
                </p>
              </div>
              <div>
                <Micro className="text-[#0d3542]/85">Through the year</Micro>
                <p className="mt-1.5 text-[14.5px] font-light leading-[1.6] text-[#35505a]/85">
                  Birthday gifts and invitation-only evenings
                </p>
              </div>
            </div>
            <p className="mt-8 max-w-[52ch] text-[11px] leading-relaxed text-[#0d3542]/70">
              Minimum spend of US$500 to qualify. Card must be presented and is not transferable. Replacement card $10. Terms subject to change.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="lg:col-span-5">
          <div className="relative h-full min-h-[340px] w-full overflow-hidden bg-[#f2ede4]">
            <NavyCorner className="bottom-0 left-0" />
            <OptimizedImage
              src={`${minioBaseUrl}/uploads/collections/default/vc.jpg?v=new`}
              alt="Attire Club membership"
              containerClassName="absolute inset-0 h-full w-full"
              className="h-full w-full object-cover"
              style={{ objectPosition: 'center' }}
              loading="lazy"
            />
          </div>
        </Reveal>
      </div>
    </div>
  </section>
)));
ClubSection.displayName = 'ClubSection';

const LookbookSection = memo(forwardRef<HTMLElement>((_props, ref) => (
  <section ref={ref} className="relative h-[clamp(420px,62vh,620px)] w-full overflow-hidden bg-[#08171d]">
    <OptimizedImage
      src={`${minioBaseUrl}/uploads/collections/default/as2.jpg?v=new`}
      alt="Lookbook"
      containerClassName="absolute inset-0 h-full w-full"
      className="h-full w-full object-cover"
      loading="lazy"
    />
    <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(8,23,29,0.92)_0%,rgba(8,23,29,0.45)_52%,rgba(8,23,29,0.12)_100%)]" />
    <div className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-end px-6 pb-14 md:px-10 md:pb-16">
      <Reveal>
        <h2 className="max-w-[14ch] font-serif text-[clamp(33px,4.4vw,59px)] leading-[1.04] text-white">
          The lookbook <span className="text-[#f5a81c]">archives</span>
        </h2>
        <p className="mt-4 max-w-[42ch] text-[15.5px] font-light leading-[1.65] text-white/85">
          Every collection since we opened.
        </p>
        <div className="mt-8">
          <TextLink to="/lookbook" tone="light">Open the lookbook</TextLink>
        </div>
      </Reveal>
    </div>
  </section>
)));
LookbookSection.displayName = 'LookbookSection';

const JournalSection = memo(forwardRef<HTMLElement, { tipsAndTricks: Tip[] }>(
  ({ tipsAndTricks }, ref) => {
    const [lead, ...rest] = tipsAndTricks;

    return (
      <section ref={ref} className="relative overflow-hidden bg-[#faf8f3] py-20 md:py-28">
        <CornerMark className="right-5 top-0 md:right-8" />
        <div className="relative mx-auto max-w-[1400px] px-6 md:px-10">
          <Reveal>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="max-w-[18ch] font-serif text-[clamp(29px,3.3vw,44px)] leading-[1.16] text-[#0d3542]">
                Three ways to style <span className="text-[#c47f08]">the jacket</span>
              </h2>
              <a
                href="https://instagram.com/attireloungeofficial"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border-b border-[#0d3542]/15 pb-1 text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542]/75 transition-colors hover:border-[#8b6b4d] hover:text-[#8b6b4d]"
              >
                More on Instagram
                <ArrowRight size={12} />
              </a>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            {lead && (
              <Reveal className="lg:col-span-6">
                <a
                  href={lead.link}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative block h-[clamp(340px,38vw,520px)] w-full overflow-hidden bg-[#f2ede4]"
                >
                  <OptimizedImage
                    src={lead.image}
                    alt={lead.title}
                    containerClassName="absolute inset-0 h-full w-full"
                    className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.03]"
                    style={{ objectPosition: 'center 20%' }}
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(8,23,29,0.85)_0%,rgba(8,23,29,0.3)_55%,transparent_100%)]" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col items-start p-6 text-left md:p-8">
                    <h3 className="max-w-[26ch] font-serif text-[23px] leading-tight text-white transition-colors group-hover:text-[#e3cbb2]">
                      {lead.title}
                    </h3>
                    <p className="mt-2 max-w-[38ch] text-[14.5px] font-light leading-[1.55] text-white/75">
                      {lead.description}
                    </p>
                  </div>
                </a>
              </Reveal>
            )}

            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-6">
              {rest.map((tip, i) => (
                <Reveal key={tip.title} delay={0.06 * (i + 1)}>
                  <a
                    href={tip.link}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative block h-[clamp(340px,38vw,520px)] w-full overflow-hidden bg-[#f2ede4]"
                  >
                    <OptimizedImage
                      src={tip.image}
                      alt={tip.title}
                      containerClassName="absolute inset-0 h-full w-full"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                      style={{ objectPosition: 'center 20%' }}
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(8,23,29,0.88)_0%,rgba(8,23,29,0.35)_55%,transparent_100%)]" />
                    <div className="absolute inset-x-0 bottom-0 flex flex-col items-start p-5 text-left">
                      <h3 className="max-w-[22ch] font-serif text-[19px] leading-snug text-white transition-colors group-hover:text-[#e3cbb2]">
                        {tip.title}
                      </h3>
                    </div>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }
));
JournalSection.displayName = 'JournalSection';

/** House letter signup. Follows the draft's `.newsletter` block, plus a phone field. */
const HouseLetterSection = memo(() => {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    // Either contact is enough to store, but neither means nothing to save.
    if (!trimmedEmail && !trimmedPhone) {
      setStatus('error');
      setMessage('Enter an email address or a phone number.');
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      await api.subscribeNewsletter({
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
        ...(trimmedPhone ? { phone_number: trimmedPhone } : {}),
      });
      setStatus('success');
      setMessage('You are on the list. One note a month.');
      setEmail('');
      setPhone('');
    } catch (error: any) {
      setStatus('error');
      setMessage(error?.response?.data?.message ?? 'Could not subscribe just now. Please try again.');
    }
  };

  const fieldClass =
    'w-full border-0 bg-transparent px-0 py-[6px] text-[16px] text-[#0d3542] placeholder:text-[#0d3542]/70 focus:outline-none focus:ring-0';
  const labelClass = 'mb-[9px] block text-[10.5px] uppercase tracking-[0.16em] text-[#0d3542]/70';

  return (
    <section className="relative overflow-hidden border-b border-[#0d3542]/12 bg-[#faf8f3] py-[clamp(52px,5.5vw,84px)]">
      <CornerMark className="bottom-0 left-5 hidden rotate-180 min-[821px]:block md:left-8" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-10">
        <div className="grid items-start gap-[34px] min-[821px]:grid-cols-2 min-[821px]:gap-[56px]">
          <div>
            <h2 className="font-serif text-[clamp(26px,2.9vw,37px)] leading-[1.22] text-[#0d3542]">
              The house <span className="text-[#c47f08]">letter</span>
            </h2>
            <p className="mt-[14px] max-w-[42ch] text-[16px] leading-[1.7] text-[#0d3542]/70">
              One note a month. No resale of your details.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="house-letter-email" className={labelClass}>
                Email address
              </label>
              <div className="border-b border-[#0d3542]/18 pb-[10px] transition-colors focus-within:border-[#0d3542]">
                <input
                  id="house-letter-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className={fieldClass}
                  disabled={status === 'loading'}
                />
              </div>
            </div>

            <div className="mt-[22px]">
              <label htmlFor="house-letter-phone" className={labelClass}>
                Phone number
              </label>
              <div className="border-b border-[#0d3542]/18 pb-[10px] transition-colors focus-within:border-[#0d3542]">
                <input
                  id="house-letter-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+855 12 345 678"
                  className={fieldClass}
                  disabled={status === 'loading'}
                />
              </div>
            </div>

            <div className="mt-[20px] flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              {status === 'success' || status === 'error' ? (
                <p className={`text-[12px] ${status === 'error' ? 'text-[#8c2f2f]' : 'text-[#8b6b4d]'}`}>
                  {message}
                </p>
              ) : (
                <p className="text-[12px] text-[#0d3542]/70">
                  No resale of your details. Unsubscribe in one click.
                </p>
              )}

              <button
                type="submit"
                disabled={status === 'loading'}
                className="whitespace-nowrap border border-[#0d3542]/80 px-[22px] py-[12px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px disabled:opacity-40"
              >
                {status === 'loading' ? 'Sending' : 'Subscribe'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
});
HouseLetterSection.displayName = 'HouseLetterSection';

const FooterSection = memo(forwardRef<HTMLElement>((_props, ref) => (
  <section ref={ref} className="bg-[#faf8f3]">
    <Footer />
  </section>
)));
FooterSection.displayName = 'FooterSection';

// --- Page -------------------------------------------------------------------

const sectionNames = ['Home', 'The house', 'Collections', 'Runway', 'Service', 'The club', 'Lookbook', 'Journal', 'Contact'];

const HomePage: React.FC = () => {
  const [activeSection, setActiveSection] = useState<number>(0);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const location = useLocation();
  const sectionsRef = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    sectionsRef.current = sectionsRef.current.slice(0, sectionNames.length);
    const handleMenuStateChange = (e: any) => {
      if (e.detail && e.detail.isMenuOpen !== undefined) setIsMenuOpen(e.detail.isMenuOpen);
    };
    window.addEventListener('menuStateChange', handleMenuStateChange);
    return () => window.removeEventListener('menuStateChange', handleMenuStateChange);
  }, []);

  const scrollToSection = useCallback((index: number) => {
    const target = sectionsRef.current[index];
    if (!target) return;
    const lenis = (window as any).lenis;
    if (lenis) lenis.scrollTo(target, { duration: 1.0 });
    else target.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = sectionsRef.current.indexOf(entry.target as HTMLElement);
          if (index !== -1) setActiveSection(index);
        });
      },
      { root: null, rootMargin: '-50% 0px -50% 0px', threshold: 0 }
    );

    sectionsRef.current.forEach((section) => {
      if (section) observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (location.hash === '#membership') {
      const timer = setTimeout(() => scrollToSection(5), 100);
      return () => clearTimeout(timer);
    }
  }, [location.hash, scrollToSection]);

  const { services, tipsAndTricks } = homePageData;

  return (
    <div className="bg-[#faf8f3]">
      <Navigation />
      <SEO
        title="Attire Lounge Official | Gentleman Styling House & Ready-to-Wear"
        description="Attire Lounge Official is Phnom Penh's styling house. Milan-certified expert styling, curated luxury menswear, and in-house alterations for the modern gentleman."
      />
      <SectionIndicator
        sections={sectionNames}
        activeSection={activeSection}
        scrollToSection={scrollToSection}
        isMenuOpen={isMenuOpen}
      />

      <main>
        <HeroSection ref={(el) => { sectionsRef.current[0] = el; }} />
        <StatementSection ref={(el) => { sectionsRef.current[1] = el; }} />
        <CollectionsSection ref={(el) => { sectionsRef.current[2] = el; }} />
        <FashionShow ref={(el: HTMLElement | null) => { sectionsRef.current[3] = el; }} />
        <HouseStatement />
        <ServicesSection ref={(el) => { sectionsRef.current[4] = el; }} services={services} />
        <ClubSection ref={(el) => { sectionsRef.current[5] = el; }} />
        <LookbookSection ref={(el) => { sectionsRef.current[6] = el; }} />
        <JournalSection ref={(el) => { sectionsRef.current[7] = el; }} tipsAndTricks={tipsAndTricks} />
        <HouseLetterSection />
        <FooterSection ref={(el) => { sectionsRef.current[8] = el; }} />
      </main>
    </div>
  );
};

export default HomePage;
