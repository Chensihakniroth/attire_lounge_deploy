// resources/js/components/pages/FavoritesPage.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import GrainOverlay from '../common/GrainOverlay.jsx';
import SEO from '../common/SEO';
import ItemCard from './collections/ItemCard';
import { useFavorites } from '../../context/FavoritesContext';
import { useProducts } from '../../hooks/useProducts';

const MDiv = m.div;

/** Four tiles in the grid's own rhythm, so the page holds its shape while the
 *  saved pieces are fetched. */
const SkeletonGrid = () => (
    <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
            <div key={i}>
                <div className="aspect-[3/4] animate-pulse bg-[#efece5]" />
                <div className="mt-3 h-4 w-3/5 animate-pulse bg-[#efece5]" />
            </div>
        ))}
    </div>
);

/** The quiet page: a serif line, one sentence, one way forward. Used for both
 *  "nothing saved" and "everything saved has gone", so they read the same. */
const QuietBlock = ({ heading, body, children }) => (
    <div className="mt-10 border-t border-[#0d3542]/12 py-[clamp(44px,6vw,80px)]">
        <h2 className="max-w-[24ch] font-serif text-[clamp(22px,2.4vw,30px)] leading-[1.2] tracking-[-0.005em] text-[#0d3542]">
            {heading}
        </h2>
        <p className="mt-4 max-w-[46ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
            {body}
        </p>
        <div className="mt-8">{children}</div>
    </div>
);

const actionClass =
    'border border-[#0d3542]/80 px-[20px] py-[10px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px';

const linkActionClass =
    'text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85 underline decoration-[#0d3542]/25 underline-offset-4 transition-colors hover:text-[#0d3542]';

const FavoritesPage = () => {
    const { favorites, toggleFavorite, clearFavorites } = useFavorites();
    const [pendingClear, setPendingClear] = useState(false);
    // Slugs already asked to leave. The refetch takes a moment; this keeps the
    // remaining tiles on screen instead of flashing the skeleton for 300ms.
    const [leaving, setLeaving] = useState([]);
    // The last page of products we actually got back. A new slugs query starts
    // from empty, and without this the grid would blank on every removal.
    const lastProducts = useRef([]);

    const hasSaved = favorites.length > 0;

    const { data, isLoading, isError } = useProducts(
        { slugs: favorites.join(','), per_page: 100 },
        hasSaved
    );

    useEffect(() => {
        if (data?.data?.length) lastProducts.current = data.data;
    }, [data]);

    /**
     * The API sorts by its own rules; this keeps the pieces in the order they
     * were saved and drops anything that has since left the catalogue.
     */
    const savedPieces = useMemo(() => {
        const products = data?.data?.length ? data.data : lastProducts.current;
        if (!products.length) return [];
        const bySlug = new Map(products.map((p) => [String(p.slug), p]));
        return favorites
            .map((slug) => bySlug.get(String(slug)))
            .filter(Boolean)
            .filter((p) => !leaving.includes(String(p.slug)));
    }, [data, favorites, leaving]);

    const removePiece = (slug) => {
        setLeaving((current) => [...current, String(slug)]);
        toggleFavorite(slug);
    };

    const count = favorites.length;
    const countLine = count === 0
        ? 'No pieces saved'
        : `${count} ${count === 1 ? 'piece' : 'pieces'} saved`;

    // Bound but unrenderable: everything saved has left the catalogue.
    const allMissing = hasSaved && !isLoading && !isError && savedPieces.length === 0;

    const clear = () => {
        clearFavorites();
        setPendingClear(false);
    };

    return (
        <div className="min-h-[100dvh] bg-[#faf8f3]">
            <SEO
                title="Saved pieces | Attire Lounge"
                description="The pieces you have kept, ready for your next fitting at the house."
            />
            <GrainOverlay />

            <header className="mx-auto max-w-[1400px] px-6 pt-9 md:px-10 md:pt-[132px]">
                <Link
                    to="/collections"
                    className="text-[11px] uppercase tracking-[0.2em] text-[#8b6b4d] transition-colors hover:text-[#0d3542]"
                >
                    All collections
                </Link>

                <div className="mt-4 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 border-b border-[#0d3542]/12 pb-6">
                    <div>
                        <h1 className="max-w-[22ch] font-serif text-[clamp(28px,3.6vw,46px)] leading-[1.1] tracking-[-0.01em] text-[#0d3542]">
                            Saved pieces
                        </h1>
                        {count > 0 && !allMissing ? (
                            <p className="mt-3 text-[12px] uppercase tracking-[0.16em] text-[#35505a]/85">
                                {countLine}
                            </p>
                        ) : null}
                    </div>

                    {hasSaved && !allMissing ? (
                        <div className="flex items-center gap-6">
                            {pendingClear ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={clear}
                                        className="border border-[#8c2f2f] px-[20px] py-[10px] text-[10.5px] uppercase tracking-[0.18em] text-[#8c2f2f] transition-colors duration-300 hover:bg-[#8c2f2f] hover:text-[#faf8f3] active:translate-y-px"
                                    >
                                        Clear {count} {count === 1 ? 'piece' : 'pieces'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPendingClear(false)}
                                        className={linkActionClass}
                                    >
                                        Keep them
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setPendingClear(true)}
                                    className="text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85 underline decoration-[#0d3542]/25 underline-offset-4 transition-colors hover:text-[#8c2f2f]"
                                >
                                    Clear all
                                </button>
                            )}
                        </div>
                    ) : null}
                </div>
            </header>

            <main className="mx-auto max-w-[1400px] px-6 pb-24 md:px-10 md:pb-32">
                <AnimatePresence mode="wait">
                    {isLoading && hasSaved && savedPieces.length === 0 ? (
                        <MDiv
                            key="loading"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="mt-10"
                        >
                            <SkeletonGrid />
                        </MDiv>
                    ) : savedPieces.length > 0 ? (
                        <MDiv
                            key="saved"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 xl:grid-cols-4"
                        >
                            {savedPieces.map((item) => (
                                <div key={item.id ?? item.slug}>
                                    <ItemCard product={item} />
                                    <button
                                        type="button"
                                        onClick={() => removePiece(item.slug)}
                                        className="mt-2 text-[10px] uppercase tracking-[0.16em] text-[#8b6b4d] transition-colors duration-300 hover:text-[#8c2f2f]"
                                        aria-label={`Remove ${item.name} from saved pieces`}
                                    >
                                        Remove
                                    </button>
                                </div>
                            ))}
                        </MDiv>
                    ) : (
                        <MDiv
                            key={allMissing ? 'missing' : 'empty'}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            {allMissing ? (
                                <QuietBlock
                                    heading="These pieces have left the catalogue."
                                    body="They were saved before the line changed. Everything else you keep is still here."
                                >
                                    <button type="button" onClick={clear} className={actionClass}>
                                        Clear the list
                                    </button>
                                </QuietBlock>
                            ) : (
                                <QuietBlock
                                    heading="Nothing saved yet."
                                    body="The heart on any piece keeps it here, until you come in to try it on."
                                >
                                    <Link to="/collections" className={actionClass}>
                                        Browse the collections
                                    </Link>
                                </QuietBlock>
                            )}
                        </MDiv>
                    )}
                </AnimatePresence>

                {savedPieces.length > 0 ? (
                    <div className="mt-16 flex flex-wrap items-center justify-between gap-x-10 gap-y-6 border-t border-[#0d3542]/12 pt-8">
                        <p className="max-w-[46ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                            Bring the list to the house and try them on. A stylist fits each piece to you.
                        </p>
                        <Link to="/contact" className={actionClass}>
                            Book an appointment
                        </Link>
                    </div>
                ) : null}
            </main>
        </div>
    );
};

export default FavoritesPage;