import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../common/SEO';

/**
 * The frame every policy page sits in: paper, one serif title, a contents
 * column that stays put, and sections divided by hairlines. No cards, no
 * icons, no gradient rules - a legal page should read like a document.
 */
const PolicyLayout = ({ title, intro, lastUpdated, sections = [], description, children }) => (
    <div className="bg-[#faf8f3] text-[#0d3542]">
        <SEO title={title} description={description || intro} />

        <div className="mx-auto max-w-[1400px] px-6 pb-24 pt-9 md:px-10 md:pb-32 md:pt-[132px]">
            <nav aria-label="Breadcrumb" className="flex items-center gap-3">
                <Link
                    to="/"
                    className="text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/70 transition-colors hover:text-[#0d3542]"
                >
                    Home
                </Link>
                <span aria-hidden="true" className="text-[10.5px] text-[#35505a]/40">
                    /
                </span>
                <span className="text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542]">{title}</span>
            </nav>

            <header className="mt-8 max-w-[46rem]">
                <h1 className="font-serif text-[clamp(30px,4vw,52px)] leading-[1.05] tracking-[-0.01em] text-[#0d3542]">
                    {title}
                </h1>
                {intro ? (
                    <p className="mt-5 max-w-[58ch] text-[15px] font-light leading-[1.75] text-[#35505a]/85">{intro}</p>
                ) : null}
                {lastUpdated ? (
                    <p className="mt-7 border-t border-[#0d3542]/12 pt-3 text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/70">
                        Last updated {lastUpdated}
                    </p>
                ) : null}
            </header>

            <div className="mt-12 grid grid-cols-1 gap-12 lg:mt-16 lg:grid-cols-12 lg:gap-16">
                {sections.length ? (
                    <nav aria-label="On this page" className="lg:col-span-3">
                        <div className="lg:sticky lg:top-32">
                            <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/70">On this page</p>
                            <ul className="mt-4 border-t border-[#0d3542]/12">
                                {sections.map((section) => (
                                    <li key={section.id} className="border-b border-[#0d3542]/12">
                                        <a
                                            href={`#${section.id}`}
                                            className="block py-2.5 text-[13px] leading-[1.4] text-[#35505a] transition-colors hover:text-[#0d3542]"
                                        >
                                            {section.title}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </nav>
                ) : null}

                <div className={`space-y-12 ${sections.length ? 'lg:col-span-8 lg:col-start-5' : 'lg:col-span-9'}`}>
                    {children}
                </div>
            </div>
        </div>
    </div>
);

export const PolicySection = ({ id, title, children }) => (
    <section id={id} className="scroll-mt-32 border-t border-[#0d3542]/12 pt-8">
        <h2 className="font-serif text-[clamp(20px,2.2vw,26px)] leading-[1.25] text-[#0d3542]">{title}</h2>
        <div className="mt-4 space-y-4 text-[15px] font-light leading-[1.75] text-[#35505a]/85">{children}</div>
    </section>
);

export const PolicyList = ({ children }) => <ul className="space-y-3">{children}</ul>;

export const PolicyItem = ({ children }) => (
    <li className="flex gap-3">
        <span aria-hidden="true" className="mt-[0.72em] h-px w-4 shrink-0 bg-[#8b6b4d]" />
        <span>{children}</span>
    </li>
);

export const PolicyNote = ({ children }) => (
    <p className="border-l-2 border-[#8b6b4d] pl-4 text-[14.5px] font-light leading-[1.7] text-[#0d3542]">{children}</p>
);

export const PolicyContact = ({ children }) => (
    <section className="border-t border-[#0d3542]/12 pt-8">
        <h2 className="font-serif text-[clamp(20px,2.2vw,26px)] leading-[1.25] text-[#0d3542]">Contacting us</h2>
        <div className="mt-4 text-[15px] font-light leading-[1.75] text-[#35505a]/85">{children}</div>
    </section>
);

export const PolicyLinks = () => (
    <dl className="mt-6 border-t border-[#0d3542]/12">
        <div className="flex items-baseline gap-6 border-b border-[#0d3542]/12 py-3">
            <dt className="w-[74px] shrink-0 text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/70">Email</dt>
            <dd className="text-[14px]">
                <a href="mailto:attireloungekh@gmail.com" className="break-all transition-colors hover:text-[#8b6b4d]">
                    attireloungekh@gmail.com
                </a>
            </dd>
        </div>
        <div className="flex items-baseline gap-6 border-b border-[#0d3542]/12 py-3">
            <dt className="w-[74px] shrink-0 text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/70">Phone</dt>
            <dd className="text-[14px]">
                <a href="tel:+85569256369" className="transition-colors hover:text-[#8b6b4d]">
                    (+855) 69 25 63 69
                </a>
            </dd>
        </div>
        <div className="flex items-baseline gap-6 border-b border-[#0d3542]/12 py-3">
            <dt className="w-[74px] shrink-0 text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/70">Shop</dt>
            <dd className="text-[14px]">
                <a
                    href="https://maps.app.goo.gl/vZbPnCNMmmiKcR9g7"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#8b6b4d]"
                >
                    10 E0, Street 03, Phnom Penh
                </a>
            </dd>
        </div>
    </dl>
);

export default PolicyLayout;
