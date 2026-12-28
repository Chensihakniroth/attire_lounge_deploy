import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useProduct, useProducts } from '../../hooks/useProducts';
import SEO from '../common/SEO';
import OptimizedImage from '../common/OptimizedImage.jsx';
import ItemCard from './collections/ItemCard';
import { useFavorites } from '../../context/FavoritesContext';
import { Product } from '../../types';

// framer-motion's prop types do not resolve under this TS config.
const MotionDiv = motion.div as any;

/** Colour word to swatch. Swatches are square here to match the page's
 *  corner-radius lock (nothing on this page is rounded). */
const COLOR_MAP: Record<string, string> = {
    black: '#1a1a1a',
    'dark-chocolate': '#3d2b1f',
    brown: '#6b4226',
    burgundy: '#722f37',
    navy: '#1b2a4a',
    charcoal: '#36454f',
    tan: '#d2b48c',
    cream: '#f5f0e1',
    white: '#ffffff',
    olive: '#556b2f',
};

const getColorHex = (colorName: string): string =>
    COLOR_MAP[colorName.toLowerCase()] || colorName;

const ProductDetailPage: React.FC = () => {
    const { productId } = useParams<{ productId: string }>();
    const navigate = useNavigate();

    const [selectedColor, setSelectedColor] = useState<string>('');
    const [selectedSize, setSelectedSize] = useState<string>('');
    const [activeTab, setActiveTab] = useState<'description' | 'details'>('description');

    const { data: product, isLoading, isError } = useProduct(productId || '');
    const { isFavorited, toggleFavorite } = useFavorites();
    const saved = !!(product && product.slug && isFavorited(product.slug));

    useEffect(() => {
        if (product) {
            if (product.colors && product.colors.length > 0) {
                setSelectedColor(product.colors[0]);
            } else if (product.color) {
                setSelectedColor(product.color);
            }
            if (product.sizes && product.sizes.length > 0) {
                setSelectedSize(product.sizes[0]);
            }
        }
    }, [product]);

    useLayoutEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, [productId]);

    const collectionSlug = useMemo(() => {
        const explicit = (product as any)?.collection_slug;
        if (explicit) return explicit;
        return (product?.collection || '').toLowerCase().replace(/\s+/g, '-');
    }, [product]);

    const productImages = useMemo(() => {
        if (!product) return [] as string[];
        if (product.images && product.images.length > 0) return product.images;
        const legacy = (product as any).image_path;
        return legacy ? [legacy] : [];
    }, [product]);

    // --- Photo carousel ------------------------------------------------------
    // The strip is a flex track holding [clone(last), ...photos, clone(first)]
    // so it can be swiped in a loop. Pointer events cover touch and mouse;
    // `touch-action: pan-y` on the stage keeps vertical page scrolling native
    // while horizontal gestures come to us. The strip follows the finger and
    // snaps to the neighbouring photo on release.
    const SLIDE_MS = 420;
    const stageRef = useRef<HTMLDivElement | null>(null);
    const settleTimer = useRef<number | null>(null);
    const dragState = useRef<{ pointerId: number; startX: number; startY: number; axis: 'x' | 'y' | null } | null>(null);
    const [trackIndex, setTrackIndex] = useState<number>(1); // 1..n = real photo, 0 and n+1 = clones
    const [animateSlide, setAnimateSlide] = useState<boolean>(true);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [dragX, setDragX] = useState<number>(0);

    const imageCount = productImages.length;
    const selectedImageIndex = imageCount > 0 ? ((trackIndex - 1) % imageCount + imageCount) % imageCount : 0;

    const slides = useMemo(() => {
        if (imageCount < 2) return productImages;
        return [productImages[imageCount - 1], ...productImages, productImages[0]];
    }, [productImages, imageCount]);

    const clearSettleTimer = () => {
        if (settleTimer.current !== null) {
            window.clearTimeout(settleTimer.current);
            settleTimer.current = null;
        }
    };

    // Once the strip has slid onto a clone, jump silently to the real photo it
    // mirrors so the loop can keep going in that direction.
    const armSettle = (index: number) => {
        clearSettleTimer();
        if (index === 0 || index === imageCount + 1) {
            settleTimer.current = window.setTimeout(() => {
                settleTimer.current = null;
                setAnimateSlide(false);
                setTrackIndex(index === 0 ? imageCount : 1);
            }, SLIDE_MS + 20);
        }
    };

    const goToIndex = (index: number) => {
        if (imageCount < 2) return;
        clearSettleTimer();
        const clamped = Math.max(0, Math.min(imageCount + 1, index));
        setAnimateSlide(true);
        setTrackIndex(clamped);
        armSettle(clamped);
    };

    const stepImage = (delta: number) => {
        if (imageCount < 2) return;
        // A parked clone shows the same picture as its real twin; step from there.
        let current = trackIndex;
        if (current === 0) current = imageCount;
        else if (current === imageCount + 1) current = 1;
        goToIndex(current + delta);
    };

    const selectImage = (index: number) => {
        if (imageCount < 2) return;
        clearSettleTimer();
        if (trackIndex === 0 || trackIndex === imageCount + 1) {
            // Snap off the clone first, then animate to the chosen photo.
            const real = trackIndex === 0 ? imageCount : 1;
            setAnimateSlide(false);
            setTrackIndex(real);
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => goToIndex(index + 1));
            });
            return;
        }
        setAnimateSlide(true);
        setTrackIndex(index + 1);
    };

    // Re-arm the transition after a silent jump (two frames so it paints first).
    useEffect(() => {
        if (animateSlide) return;
        let second = 0;
        const first = window.requestAnimationFrame(() => {
            second = window.requestAnimationFrame(() => setAnimateSlide(true));
        });
        return () => {
            window.cancelAnimationFrame(first);
            window.cancelAnimationFrame(second);
        };
    }, [animateSlide]);

    useEffect(() => {
        clearSettleTimer();
        dragState.current = null;
        setTrackIndex(1);
        setDragX(0);
        setIsDragging(false);
        setAnimateSlide(true);
    }, [productId]);

    useEffect(() => () => clearSettleTimer(), []);

    // Desktop: horizontal two-finger swipe (trackpad) or tilt wheel walks the
    // gallery. React's synthetic wheel listener is passive, so bind a
    // non-passive one on the stage to keep the browser from hijacking it.
    const wheelLock = useRef(0);
    useEffect(() => {
        const stage = stageRef.current;
        if (!stage || imageCount < 2) return;

        const onWheel = (event: WheelEvent) => {
            if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return; // vertical wheel scrolls the page
            event.preventDefault();
            if (Math.abs(event.deltaX) < 12) return;
            const now = Date.now();
            if (now - wheelLock.current < 450) return; // one photo per gesture burst
            wheelLock.current = now;
            stepImage(event.deltaX > 0 ? 1 : -1);
        };

        stage.addEventListener('wheel', onWheel, { passive: false });
        return () => stage.removeEventListener('wheel', onWheel);
    }, [imageCount, trackIndex]);

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            stepImage(-1);
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            stepImage(1);
        }
    };

    const isTransitioning = animateSlide && !isDragging;

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (imageCount < 2) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        // The arrow buttons sit inside the stage; a tap there is a click, not a drag.
        if ((event.target as HTMLElement).closest('button')) return;
        dragState.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            axis: null,
        };
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const drag = dragState.current;
        if (!drag || drag.pointerId !== event.pointerId) return;

        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;

        if (!drag.axis) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
            if (drag.axis === 'y') return; // let the page scroll
            try {
                event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
                /* ignore */
            }
            clearSettleTimer();
            setIsDragging(true);
        }

        if (drag.axis !== 'x') return;
        const width = stageRef.current?.clientWidth ?? window.innerWidth;
        setDragX(Math.max(-width, Math.min(width, dx)));
    };

    const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
        const drag = dragState.current;
        if (!drag || drag.pointerId !== event.pointerId) return;

        const dx = event.clientX - drag.startX;
        dragState.current = null;
        const width = stageRef.current?.clientWidth ?? 360;
        const threshold = Math.min(80, Math.max(36, width * 0.15));

        setIsDragging(false);
        setDragX(0);

        if (drag.axis === 'x' && Math.abs(dx) > threshold) {
            stepImage(dx < 0 ? 1 : -1);
        }
    };

    // Related pieces come from the same collection; the featured endpoint only
    // ever returns eight house picks, which are usually from another season.
    const { data: relatedData } = useProducts({ category: collectionSlug || undefined, per_page: 6 });

    const related = useMemo(
        () =>
            ((relatedData as any)?.data || [])
                .filter((p: Product) => p.slug !== product?.slug)
                .slice(0, 4),
        [relatedData, product]
    );

    if (isLoading) {
        return (
            <div className="min-h-[100dvh] bg-[#faf8f3] px-6 pt-[140px] md:px-10">
                <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
                    <div className="aspect-[4/5] animate-pulse bg-[#efece5] lg:col-span-7" />
                    <div className="space-y-4 lg:col-span-5">
                        <div className="h-3 w-24 animate-pulse bg-[#efece5]" />
                        <div className="h-9 w-3/4 animate-pulse bg-[#efece5]" />
                        <div className="h-3 w-1/2 animate-pulse bg-[#efece5]" />
                        <div className="h-24 w-full animate-pulse bg-[#efece5]" />
                    </div>
                </div>
            </div>
        );
    }

    if (isError || !product) {
        return (
            <div className="flex min-h-[100dvh] flex-col justify-center bg-[#faf8f3] px-6 md:px-10">
                <div className="mx-auto w-full max-w-[1400px]">
                    <h1 className="font-serif text-[clamp(26px,3vw,38px)] leading-[1.15] text-[#0d3542]">
                        That piece is no longer here
                    </h1>
                    <p className="mt-4 max-w-[54ch] text-[15px] font-light leading-[1.7] text-[#35505a]/85">
                        It may have sold. Write to us and we will tell you whether another is coming.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-6">
                        <Link
                            to="/collections"
                            className="border border-[#0d3542]/80 px-[22px] py-[12px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3]"
                        >
                            The collections
                        </Link>
                        <Link
                            to="/contact"
                            className="text-[11px] uppercase tracking-[0.18em] text-[#8b6b4d] transition-colors hover:text-[#0d3542]"
                        >
                            Write to us
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const productColors = product.colors || (product.color ? [product.color] : []);
    const productSizes = product.sizes || [];
    const hasImages = productImages.length > 0;

    return (
        <div className="min-h-[100dvh] bg-[#faf8f3]">
            <SEO
                title={product.meta_title || `${product.name} | ${product.collection}`}
                description={
                    product.meta_description
                    || product.description
                    || `${product.name} from the ${product.collection}, at Attire Lounge.`
                }
                image={hasImages ? productImages[0] : undefined}
            />

            <div className="mx-auto max-w-[1400px] px-6 pt-[96px] md:px-10 md:pt-[124px]">
                <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/85">
                    <Link to="/collections" className="transition-colors hover:text-[#0d3542]">
                        Collections
                    </Link>
                    {product.collection ? (
                        <>
                            <span aria-hidden="true">/</span>
                            <Link
                                to={`/products?collection=${collectionSlug}`}
                                className="transition-colors hover:text-[#0d3542]"
                            >
                                {product.collection}
                            </Link>
                        </>
                    ) : null}
                    <span aria-hidden="true">/</span>
                    <span className="text-[#0d3542]">{product.name}</span>
                </nav>
            </div>

            <main className="mx-auto mt-8 max-w-[1400px] px-6 pb-24 md:px-10 md:pb-32 lg:mt-12">
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
                    {/* Photography */}
                    <div className="lg:col-span-7">
                        <div className="lg:sticky lg:top-[96px]">
                            <div
                                ref={stageRef}
                                role="group"
                                aria-label="Product photographs"
                                tabIndex={0}
                                className="relative aspect-[4/5] cursor-grab overflow-hidden bg-[#efece5] select-none active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0d3542]"
                                style={{ touchAction: 'pan-y' }}
                                onPointerDown={handlePointerDown}
                                onPointerMove={handlePointerMove}
                                onPointerUp={endDrag}
                                onPointerCancel={endDrag}
                                onKeyDown={handleKeyDown}
                            >
                                {hasImages ? (
                                    <div
                                        className={`flex h-full w-full will-change-transform ${
                                            isTransitioning
                                                ? 'transition-transform duration-[420ms] ease-[cubic-bezier(0.22,0.61,0.36,1)]'
                                                : ''
                                        }`}
                                        style={{ transform: `translate3d(calc(${-trackIndex * 100}% + ${dragX}px), 0, 0)` }}
                                    >
                                        {slides.map((image, i) => (
                                            <div key={`${i}-${image}`} className="h-full w-full shrink-0">
                                                <OptimizedImage
                                                    src={image}
                                                    alt={product.name}
                                                    objectFit="cover"
                                                    containerClassName="h-full w-full"
                                                    className="h-full w-full"
                                                    priority={i === trackIndex}
                                                    loading="eager"
                                                    draggable={false}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center">
                                        <span className="text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85">
                                            No photograph yet
                                        </span>
                                    </div>
                                )}
                                {productImages.length > 1 ? (
                                    <>
                                        <button
                                            type="button"
                                            aria-label="Previous photograph"
                                            onClick={() => stepImage(-1)}
                                            className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center bg-[#faf8f3]/90 text-[#0d3542] transition-colors hover:bg-[#faf8f3]"
                                        >
                                            <span aria-hidden="true">←</span>
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Next photograph"
                                            onClick={() => stepImage(1)}
                                            className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center bg-[#faf8f3]/90 text-[#0d3542] transition-colors hover:bg-[#faf8f3]"
                                        >
                                            <span aria-hidden="true">→</span>
                                        </button>
                                        <span className="pointer-events-none absolute bottom-3 right-3 z-10 bg-[#0d3542]/85 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#faf8f3]">
                                            {selectedImageIndex + 1} / {productImages.length}
                                        </span>
                                    </>
                                ) : null}
                            </div>

                            {productImages.length > 1 ? (
                                <div className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1 touch-pan-x snap-x" role="tablist" aria-label="Photographs">
                                    {productImages.map((image, i) => (
                                        <button
                                            key={image ?? i}
                                            type="button"
                                            role="tab"
                                            aria-selected={i === selectedImageIndex}
                                            aria-label={`Photograph ${i + 1}`}
                                            onClick={() => selectImage(i)}
                                            className={`relative h-20 w-16 flex-none snap-start overflow-hidden border transition-colors duration-300 ${
                                                i === selectedImageIndex ? 'border-[#0d3542]' : 'border-transparent opacity-65 hover:opacity-100'
                                            }`}
                                        >
                                            <OptimizedImage
                                                src={image}
                                                alt={`${product.name}, photograph ${i + 1}`}
                                                objectFit="cover"
                                                containerClassName="h-full w-full"
                                            />
                                        </button>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    </div>

                    {/* Details */}
                    <div className="lg:col-span-5">
                        <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#8b6b4d]">
                            {product.collection || 'Attire Lounge'}
                        </p>
                        <p className="mt-1 text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/85">
                            {product.category}
                        </p>

                        <h1 className="mt-4 font-serif text-[clamp(26px,3vw,38px)] leading-[1.15] tracking-[-0.01em] text-[#0d3542]">
                            {product.name}
                        </h1>

                        {product.is_new ? (
                            <p className="mt-2 text-[10.5px] uppercase tracking-[0.16em] text-[#8b6b4d]">New arrival</p>
                        ) : null}

                        {productColors.length > 0 ? (
                            <div className="mt-8">
                                <h2 className="text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85">
                                    Colour
                                    {selectedColor ? ` · ${selectedColor.charAt(0).toUpperCase()}${selectedColor.slice(1)}` : ''}
                                </h2>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {productColors.map((color) => (
                                        <button
                                            key={color}
                                            type="button"
                                            onClick={() => setSelectedColor(color)}
                                            aria-pressed={selectedColor === color}
                                            aria-label={color}
                                            title={color}
                                            className={`h-7 w-7 border transition-all duration-200 ${
                                                selectedColor === color
                                                    ? 'border-[#0d3542] ring-1 ring-[#0d3542] ring-offset-2 ring-offset-[#faf8f3]'
                                                    : 'border-[#0d3542]/25 hover:border-[#0d3542]/60'
                                            }`}
                                            style={{ backgroundColor: getColorHex(color) }}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        {productSizes.length > 0 ? (
                            <div className="mt-8">
                                <h2 className="text-[10.5px] uppercase tracking-[0.18em] text-[#35505a]/85">
                                    Size
                                    {selectedSize ? ` · ${selectedSize}` : ''}
                                </h2>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {productSizes.map((size) => (
                                        <button
                                            key={size}
                                            type="button"
                                            onClick={() => setSelectedSize(size)}
                                            aria-pressed={selectedSize === size}
                                            className={`min-w-[48px] border px-3 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors duration-200 ${
                                                selectedSize === size
                                                    ? 'border-[#0d3542] bg-[#0d3542] text-[#faf8f3]'
                                                    : 'border-[#0d3542]/25 text-[#35505a]/85 hover:border-[#0d3542]/60 hover:text-[#0d3542]'
                                            }`}
                                        >
                                            {size}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : null}

                        <div className="mt-10 border-t border-[#0d3542]/12 pt-8">
                            <button
                                type="button"
                                onClick={() => navigate('/contact')}
                                className="w-full border border-[#0d3542]/80 px-[22px] py-[14px] text-[10.5px] uppercase tracking-[0.18em] text-[#0d3542] transition-colors duration-300 hover:bg-[#0d3542] hover:text-[#faf8f3] active:translate-y-px"
                            >
                                Book an appointment
                            </button>
                            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
                                <p className="max-w-[42ch] text-[12px] font-light leading-[1.6] text-[#35505a]/85">
                                    Complimentary styling advice, and the stylist sees it on you before you commit.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => toggleFavorite(product.slug)}
                                    aria-pressed={saved}
                                    className={`text-[10.5px] uppercase tracking-[0.18em] underline underline-offset-4 transition-colors duration-300 ${
                                        saved
                                            ? 'text-[#c47f08] decoration-[#c47f08]/40 hover:text-[#8b6b4d]'
                                            : 'text-[#8b6b4d] decoration-[#0d3542]/25 hover:text-[#0d3542]'
                                    }`}
                                >
                                    {saved ? 'Saved to your list' : 'Save this piece'}
                                </button>
                            </div>
                        </div>

                        <div className="mt-10">
                            <div className="flex gap-6 border-b border-[#0d3542]/12">
                                {(['description', 'details'] as const).map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setActiveTab(tab)}
                                        aria-selected={activeTab === tab}
                                        className={`relative -mb-px pb-3 text-[10.5px] uppercase tracking-[0.18em] transition-colors duration-200 ${
                                            activeTab === tab
                                                ? 'text-[#0d3542]'
                                                : 'text-[#35505a]/85 hover:text-[#0d3542]'
                                        }`}
                                    >
                                        {tab === 'description' ? 'Description' : 'Details'}
                                        {activeTab === tab ? (
                                            <span className="absolute inset-x-0 bottom-0 h-px bg-[#0d3542]" />
                                        ) : null}
                                    </button>
                                ))}
                            </div>

                            <AnimatePresence mode="wait">
                                {activeTab === 'description' ? (
                                    <MotionDiv
                                        key="description"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className="pt-5"
                                    >
                                        <p className="max-w-[62ch] text-[14.5px] font-light leading-[1.75] text-[#35505a]/85">
                                            {product.description
                                                || product.detailed_description
                                                || 'A piece from the current season. Write to us for fabric and fit notes.'}
                                        </p>
                                    </MotionDiv>
                                ) : (
                                    <MotionDiv
                                        key="details"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className="pt-5"
                                    >
                                        {[
                                            ['Fabric', (product as any).fabric],
                                            ['Fit', (product as any).fit],
                                            ['Silhouette', product.silhouette],
                                            ['Details', product.details],
                                        ]
                                            .filter(([, value]) => Boolean(value))
                                            .map(([label, value]) => (
                                                <div
                                                    key={label as string}
                                                    className="flex items-baseline justify-between gap-6 border-b border-[#0d3542]/10 py-2.5"
                                                >
                                                    <span className="text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/85">
                                                        {label}
                                                    </span>
                                                    <span className="text-right text-[13px] text-[#0d3542]">{value}</span>
                                                </div>
                                            ))}
                                        {!(product as any).fabric && !product.silhouette && !product.details ? (
                                            <p className="text-[14px] font-light leading-[1.7] text-[#35505a]/85">
                                                Fabric and finishing notes are kept in the studio. Ask the stylist and we will send them.
                                            </p>
                                        ) : null}
                                    </MotionDiv>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </main>

            {related.length > 0 ? (
                <section className="border-t border-[#faf8f3]/15 bg-[#0d3542]">
                    <div className="mx-auto max-w-[1400px] px-6 py-16 md:px-10 md:py-20">
                        <h2 className="font-serif text-[clamp(22px,2.4vw,30px)] leading-[1.2] text-[#faf8f3]">
                            More from {product.collection || 'the house'}
                        </h2>
                        <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
                            {related.map((item: Product) => (
                                <ItemCard key={item.id} product={item} tone="dark" />
                            ))}
                        </div>
                    </div>
                </section>
            ) : null}
        </div>
    );
};

export default ProductDetailPage;