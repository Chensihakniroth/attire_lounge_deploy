import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import OptimizedImage from '../common/OptimizedImage.jsx';
import SEO from '../common/SEO';
import minioBaseUrl from '../../config.js';
import { useCollections } from '../../hooks/useProducts';

const EASE = [0.16, 1, 0.3, 1];

/** Width of each collection in the twelve-column grid. The first pair shares a
 *  row at uneven widths, the rest pair up evenly, so the index never reads as
 *  three identical cards per line. */
const spanFor = (index) => {
    if (index === 0) return 'lg:col-span-7';
    if (index === 1) return 'lg:col-span-5';
    return 'lg:col-span-6';
};

const SkeletonGrid = () => (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-16">
        {[0, 1, 2, 3].map((i) => (
            <div key={i} className={spanFor(i)}>
                <div className="aspect-[4/3] animate-pulse bg-[#efece5]" />
                <div className="mt-4 h-5 w-2/5 animate-pulse bg-[#efece5]" />
            </div>
        ))}
    </div>
);

const CollectionsPage = () => {
    const reduceMotion = useReducedMotion();
    const { data: rawCollections, isLoading, isError } = useCollections();

    const collections = useMemo(() => {
        if (!rawCollections) return [];

        return rawCollections.map((c) => {
            let imageUrl = c.image_url;

            // Relative paths from the CMS need the asset host in front of them.
            if (!imageUrl || (!imageUrl.startsWith('http') && c.image)) {
                const path = c.image?.startsWith('/') ? c.image : `/${c.image}`;
                imageUrl = `${minioBaseUrl}${path}`;
            }

            return { ...c, title: c.name, image: imageUrl };
        });
    }, [rawCollections]);

    return (
        <div className="min-h-[100dvh] bg-[#faf8f3]">
            <SEO
                title="Collections | Attire Lounge"
                description="Every season the house has shown, photographed the way it is worn."
            />

            <header className="mx-auto max-w-[1400px] px-6 pt-9 md:px-10 md:pt-[132px]">
                <h1 className="max-w-[20ch] font-serif text-[clamp(30px,4vw,52px)] leading-[1.1] tracking-[-0.01em] text-[#0d3542]">
                    The collections
                </h1>
                <p className="mt-5 max-w-[54ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                    Each season the house has dressed, kept in one place and photographed off the rail.
                </p>
                <div className="mt-10 border-t border-[#0d3542]/12 pt-6">
                    <Link
                        to="/products"
                        className="text-[11px] uppercase tracking-[0.2em] text-[#8b6b4d] transition-colors hover:text-[#0d3542]"
                    >
                        Browse every piece
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-[1400px] px-6 pb-24 pt-12 md:px-10 md:pb-32">
                {isLoading ? (
                    <SkeletonGrid />
                ) : isError ? (
                    <p className="border-t border-[#0d3542]/12 pt-8 text-[14px] font-light leading-[1.7] text-[#35505a]/85">
                        The collections could not be loaded. Refresh the page, or write to us on Telegram and we will send the lookbook.
                    </p>
                ) : collections.length === 0 ? (
                    <p className="border-t border-[#0d3542]/12 pt-8 text-[14px] font-light text-[#35505a]/85">
                        No collections are published yet.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-16">
                        {collections.map((collection, index) => (
                            <motion.div
                                key={collection.id ?? collection.slug ?? index}
                                className={spanFor(index)}
                                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.15 }}
                                transition={{
                                    duration: 0.55,
                                    delay: Math.min(index, 5) * 0.05,
                                    ease: EASE,
                                }}
                            >
                                <Link
                                    to={`/products?collection=${collection.slug}`}
                                    className="group block"
                                >
                                    <div
                                        className={`relative overflow-hidden bg-[#efece5] ${
                                            index < 2
                                                // The opening pair is uneven by width, so its height is
                                                // fixed instead of following the aspect ratio — otherwise
                                                // the narrower tile ends short of its neighbour.
                                                ? 'aspect-[4/3] lg:aspect-auto lg:h-[clamp(360px,36vw,520px)]'
                                                : 'aspect-[4/3]'
                                        }`}
                                    >
                                        <OptimizedImage
                                            src={collection.image}
                                            alt={collection.title}
                                            containerClassName="h-full w-full"
                                            className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.03]"
                                        />
                                    </div>

                                    <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-[#0d3542]/12 pt-3">
                                        <h2 className="font-serif text-[clamp(19px,1.7vw,25px)] leading-[1.3] text-[#0d3542] transition-colors duration-300 group-hover:text-[#8b6b4d]">
                                            {collection.title}
                                        </h2>
                                        {collection.year ? (
                                            <span className="shrink-0 text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85">
                                                {collection.year}
                                            </span>
                                        ) : null}
                                    </div>

                                    {/* Name and season only: the descriptions are generic
                                        and made the tiles' bottoms ragged. */}
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default CollectionsPage;