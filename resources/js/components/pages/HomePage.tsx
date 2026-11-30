// resources/js/components/pages/HomePage.tsx
// Storefront home page. Layout follows docs/design/ui-draft/storefront.html:
// natural scroll, hairline rules, one message per section, serif display type.
// Sections keep their original content and imagery; only the composition changed.
import React, { useEffect, useRef, useState, useCallback, forwardRef, memo, ReactElement } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Users, Scissors, Coffee, ArrowRight, Gift, Wine, Crown } from 'lucide-react';
import Footer from '../layouts/Footer.jsx';
import { Link, useLocation } from 'react-router-dom';
import SectionIndicator from './SectionIndicator.jsx';
import FashionShow from '../sections/FashionShow.jsx';
import OptimizedImage from '../common/OptimizedImage.jsx';
import SEO from '../common/SEO';
import Navigation from '../layouts/Navigation.jsx';
import minioBaseUrl from '../../config.js';
import api from '../../api';

interface Service {
  name: string;
  description: string;
  icon: ReactElement;
}

interface Tip {
  title: string;
  image: string;
  link: string;
  description: string;
}

interface ServiceEntry extends Service {
  meta?: string;
}

interface HomePageData {
  services: ServiceEntry[];
  tipsAndTricks: Tip[];
}

// --- Copy and content -------------------------------------------------------

const homePageData: HomePageData = {
  services: [
    {
      name: 'Milan-certified styling',
      description: 'A free session with a stylist who will build the look around you, not around the rail.',
      icon: <Users size={18} />,
      meta: 'Complimentary',
    },
    {
      name: 'The perfect fit',
      description: 'Diverse sizing plus in-house alterations, so the garment answers to you.',
      icon: <Scissors size={18} />,
      meta: 'In house',
    },
    {
      name: 'A slower appointment',
      description: 'A quiet room and something to drink while you decide. No queue, no pressure.',
      icon: <Coffee size={18} />,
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

const clubTiers = [
  { spend: '$500 to $1,000', discount: '8% off' },
  { spend: '$1,001 to $1,500', discount: '10% off' },
  { spend: '$1,500 and above', discount: '15% off' },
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
        ? "group inline-flex items-center gap-2.5 border-b border-white/30 pb-1 text-[10.5px] font-medium uppercase tracking-[0.19em] text-white/90 transition-colors duration-300 hover:border-[#f5a81c] hover:text-white"
        : "group inline-flex items-center gap-2.5 border-b border-[#0d3542]/18 pb-1 text-[10.5px] font-medium uppercase tracking-[0.19em] text-[#0d3542]/85 transition-colors duration-300 hover:border-[#8b6b4d] hover:text-[#0d3542]"
    }
  >
    {children}
    <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-1" />
  </Link>
);

// --- Sections ---------------------------------------------------------------

const HeroSection = memo(forwardRef<HTMLElement, { scrollToSection: (i: number) => void }>(
  ({ scrollToSection }, ref) => (
    <section className="relative snap-section overflow-hidden min-h-screen h-screen" ref={ref}>
      <div className="absolute inset-0 w-full h-full overflow-hidden">
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          className="absolute w-full h-full object-cover"
          style={{ objectPosition: 'center 60%' }}
        >
          <source src="https://bucket-production-4ca0.up.railway.app/product-assets/uploads/asset/ALII.webm" type="video/webm" />
        </video>
        {/* Cleaner gradient overlay: clearer centre, darkened edges for focus */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        className="relative z-10 h-full flex flex-col items-center justify-center px-4 w-full"
      >
        {/* Logo */}
        <OptimizedImage
          src={`${minioBaseUrl}/uploads/asset/AL_logo.png`}
          alt="Attire Lounge Official"
          containerClassName="h-auto w-full max-w-[240px] md:max-w-md drop-shadow-[0_10px_40px_rgba(0,0,0,0.7)]"
          className="mb-6"
          bgClassName="bg-transparent"
          priority={true}
          loading="eager"
          objectFit="contain"
        />

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-12 flex flex-col items-center gap-4 cursor-pointer group mix-blend-screen w-full"
          onClick={() => scrollToSection(1)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 1 }}
        >
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 1 }}
            className="text-white/75 text-base md:text-2xl font-light tracking-wide text-center leading-snug w-full"
          >
            We help you create the right outfit for any special occasion and daily-wear.
          </motion.p>
          <span className="text-xs md:text-sm tracking-[0.5em] text-white/80 uppercase group-hover:text-white transition-colors duration-500">
            Discover
          </span>
          <div className="flex flex-col items-center gap-1">
            <div className="w-[1px] h-8 bg-white/20 rounded-full overflow-hidden">
              <motion.div
                className="w-full h-1/2 bg-gradient-to-b from-transparent to-[#f5a81c]"
                animate={{ y: ['-100%', '100%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              />
            </div>
            <svg
              width="12"
              height="8"
              viewBox="0 0 12 8"
              fill="none"
              className="text-[#0d3542]/70 group-hover:text-[#0d3542]/80 transition-colors duration-500"
            >
              <path d="M1 1L6 6L11 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </motion.div>
      </motion.div>
    </section>
  )
));
HeroSection.displayName = 'HeroSection';

const StatementSection = memo(forwardRef<HTMLElement>((_props, ref) => (
  <section ref={ref} className="bg-[#faf8f3] py-20 md:py-28">
    <div className="mx-auto max-w-[1400px] px-6 md:px-10">
      <div className="grid gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          <h2 className="max-w-[20ch] font-serif text-[clamp(28px,3.6vw,48px)] leading-[1.12] text-[#0d3542]">
            Ready-to-wear, cut for the life you actually lead.
          </h2>
        </Reveal>
        <Reveal delay={0.1} className="lg:col-span-5 lg:pt-3">
          <p className="max-w-[46ch] text-[15px] font-light leading-[1.75] text-[#35505a]/80">
            From the precision of our Office line to the Groom collections, each piece is chosen to work across the week rather than for a single evening.
          </p>
        </Reveal>
      </div>
    </div>
  </section>
)));
StatementSection.displayName = 'StatementSection';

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
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08171d]/75 via-transparent to-transparent" />
                </div>
                <div className="pt-5">
                  <h3 className="font-serif text-[22px] leading-tight text-[#0d3542]">{tile.title}</h3>
                  <p className="mt-2 max-w-[42ch] text-[14px] font-light leading-[1.6] text-[#35505a]/80">{tile.copy}</p>
                  <span className="mt-4 inline-flex items-center gap-2 border-b border-[#0d3542]/15 pb-1 text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542]/80 transition-colors group-hover:border-[#f5a81c] group-hover:text-[#8b6b4d]">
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
    <section ref={ref} className="bg-[#f2ede4] py-20 md:py-28">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
          <Reveal className="lg:col-span-5">
            <div className="relative h-full min-h-[380px] w-full overflow-hidden bg-[#faf8f3]">
              <OptimizedImage
                src={`${minioBaseUrl}/uploads/collections/default/both.jpg?v=new`}
                alt="Inside the house"
                containerClassName="absolute inset-0 h-full w-full"
                className="h-full w-full object-cover"
                style={{ objectPosition: 'center' }}
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a2a34]/70 via-transparent to-transparent" />
            </div>
          </Reveal>

          <div className="lg:col-span-7">
            <Reveal>
              <h2 className="font-serif text-[clamp(26px,3vw,40px)] leading-[1.16] text-[#0d3542]">
                At your service
              </h2>
              <p className="mt-4 max-w-[52ch] text-[15px] font-light leading-[1.7] text-[#35505a]/65">
                Three things that come with every purchase, whether it is a full wardrobe or a single shirt.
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
                      <h3 className="flex items-center gap-3 text-[15px] font-medium text-[#0d3542]">
                        <span className="text-[#7a5c40]">{React.cloneElement(service.icon, { size: 16 } as any)}</span>
                        {service.name}
                      </h3>
                      <p className="mt-2 max-w-[46ch] text-[13.5px] font-light leading-[1.65] text-[#35505a]/80">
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
                <TextLink to="/contact">Book a session</TextLink>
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
  <section ref={ref} className="bg-[#faf8f3] py-20 md:py-28">
    <div className="mx-auto max-w-[1400px] px-6 md:px-10">
      <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <Reveal>
            <div className="flex items-center gap-3">
              <Crown size={16} className="text-[#8b6b4d]" />
              <Micro className="text-[#8b6b4d]">The Attire Club</Micro>
            </div>
            <h2 className="mt-5 max-w-[18ch] font-serif text-[clamp(26px,3vw,40px)] leading-[1.16] text-[#0d3542]">
              Privileged pricing, quietly applied.
            </h2>
            <p className="mt-4 max-w-[48ch] text-[15px] font-light leading-[1.7] text-[#35505a]/65">
              Spend across the year and the card starts working for you. No points to collect, no app to open.
            </p>
          </Reveal>

          <Reveal delay={0.1}>
            <ul className="mt-10">
              {clubTiers.map((tier) => (
                <li
                  key={tier.spend}
                  className="flex items-baseline justify-between gap-6 border-t border-[#0d3542]/12 py-5"
                >
                  <span className="text-[14px] font-light tabular-nums text-[#35505a]/75">{tier.spend}</span>
                  <span className="font-serif text-[19px] text-[#0d3542]">{tier.discount}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <Wine size={16} className="mt-0.5 flex-shrink-0 text-[#7a5c40]" />
                <div>
                  <Micro className="text-[#0d3542]/85">Partner houses</Micro>
                  <p className="mt-1.5 text-[13px] font-light leading-[1.6] text-[#35505a]/80">
                    10% at CUFFEINE, 8% at Kravat Bar
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Gift size={16} className="mt-0.5 flex-shrink-0 text-[#7a5c40]" />
                <div>
                  <Micro className="text-[#0d3542]/85">Through the year</Micro>
                  <p className="mt-1.5 text-[13px] font-light leading-[1.6] text-[#35505a]/80">
                    Birthday gifts and invitation-only evenings
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-8 max-w-[52ch] text-[11px] leading-relaxed text-[#0d3542]/70">
              Minimum spend of US$500 to qualify. Card must be presented and is not transferable. Replacement card $10. Terms subject to change.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="lg:col-span-5">
          <div className="relative h-full min-h-[340px] w-full overflow-hidden bg-[#f2ede4]">
            <OptimizedImage
              src={`${minioBaseUrl}/uploads/collections/default/vc.jpg?v=new`}
              alt="Attire Club membership"
              containerClassName="absolute inset-0 h-full w-full"
              className="h-full w-full object-cover"
              style={{ objectPosition: 'center' }}
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d3542]/60 via-transparent to-transparent" />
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
    <div className="absolute inset-0 bg-gradient-to-t from-[#08171d] via-[#08171d]/55 to-[#08171d]/40" />
    <div className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-end px-6 pb-14 md:px-10 md:pb-16">
      <Reveal>
        <h2 className="max-w-[14ch] font-serif text-[clamp(30px,4vw,54px)] leading-[1.04] text-white">
          The lookbook archives
        </h2>
        <p className="mt-4 max-w-[42ch] text-[14px] font-light leading-[1.65] text-white/85">
          Every collection since we opened, photographed the way it is worn.
        </p>
        <div className="mt-8">
          <TextLink to="/lookbook" tone="light">Open the archive</TextLink>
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
      <section ref={ref} className="bg-[#faf8f3] py-20 md:py-28">
        <div className="mx-auto max-w-[1400px] px-6 md:px-10">
          <Reveal>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="max-w-[18ch] font-serif text-[clamp(26px,3vw,40px)] leading-[1.16] text-[#0d3542]">
                Three ways to style the jacket
              </h2>
              <a
                href="https://instagram.com/attireloungeofficial"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border-b border-[#0d3542]/15 pb-1 text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542]/75 transition-colors hover:border-[#f5a81c] hover:text-[#8b6b4d]"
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col items-end p-6 text-right md:p-8">
                    <h3 className="max-w-[26ch] font-serif text-[21px] leading-tight text-white transition-colors group-hover:text-[#f5a81c]">
                      {lead.title}
                    </h3>
                    <p className="mt-2 max-w-[38ch] text-[13px] font-light leading-[1.55] text-white/75">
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex flex-col items-end p-5 text-right">
                      <h3 className="max-w-[22ch] font-serif text-[17px] leading-snug text-white transition-colors group-hover:text-[#f5a81c]">
                        {tip.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 max-w-[28ch] text-[12px] font-light leading-[1.5] text-white/75">
                        {tip.description}
                      </p>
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
    'w-full border-0 bg-transparent px-0 py-[6px] text-[15px] text-[#0d3542] placeholder:text-[#0d3542]/70 focus:outline-none focus:ring-0';
  const labelClass = 'mb-[9px] block text-[10.5px] uppercase tracking-[0.16em] text-[#0d3542]/70';

  return (
    <section className="border-b border-[#0d3542]/12 bg-[#faf8f3] py-[clamp(52px,5.5vw,84px)]">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <div className="grid items-start gap-[34px] min-[821px]:grid-cols-2 min-[821px]:gap-[56px]">
          <div>
            <h2 className="font-serif text-[clamp(24px,2.6vw,34px)] leading-[1.22] text-[#0d3542]">
              The house letter
            </h2>
            <p className="mt-[14px] max-w-[42ch] text-[14.5px] leading-[1.7] text-[#0d3542]/70">
              One note a month: new arrivals, styling notes, and the appointments opening up first.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="house-letter-email" className={labelClass}>
                Email address
              </label>
              <div className="border-b border-[#0d3542]/18 pb-[10px]">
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
              <div className="border-b border-[#0d3542]/18 pb-[10px]">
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
                <p className={`text-[12px] ${status === 'error' ? 'text-red-300/80' : 'text-[#8b6b4d]'}`}>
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
                className="text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors hover:text-[#8b6b4d] disabled:opacity-50"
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
        <HeroSection ref={(el) => { sectionsRef.current[0] = el; }} scrollToSection={scrollToSection} />
        <StatementSection ref={(el) => { sectionsRef.current[1] = el; }} />
        <CollectionsSection ref={(el) => { sectionsRef.current[2] = el; }} />
        <FashionShow ref={(el: HTMLElement | null) => { sectionsRef.current[3] = el; }} />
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