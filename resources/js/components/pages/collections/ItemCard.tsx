import React, { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import OptimizedImage from '../../common/OptimizedImage.jsx';
import { Product } from '../../../types';
import { useFavorites } from '../../../context/FavoritesContext';

interface ItemCardProps {
    product: Product;
    tone?: 'light' | 'dark';
    /** Called instead of the context toggle when the page needs to track the
     *  removal itself (the saved list keeps the grid still while it refetches). */
    onToggle?: (slug: string) => void;
}

/**
 * Catalogue tile: photograph, then the name set underneath it. No price is
 * shown in the storefront, matching the rest of the house (enquiries go
 * through an appointment).
 */
const ItemCard: React.FC<ItemCardProps> = memo(({ product, onToggle, tone = 'light' }) => {
    const navigate = useNavigate();
    const { isFavorited, toggleFavorite } = useFavorites();

    // Support both the old Product type (images[]) and the API shape.
    const imageUrl = product.images?.[0]
        ?? (product as any).image_path
        ?? (product as any).thumbnail
        ?? '/images/placeholder.jpg';
    const fallbackUrl = product.images?.[1] ?? null;

    const slug = product.slug ?? (product as any).slug;
    const hasSlug = !!slug && slug !== 'undefined' && String(slug).trim() !== '';
    const collection = (product as any).collection;
    const isNew = (product as any).is_new;

    const open = () => {
        if (hasSlug) navigate(`/product/${slug}`);
    };

    const saved = hasSlug ? isFavorited(slug) : false;

    // Sits inside the tile, so both the click and the keyboard selection have to
    // be stopped before they reach the card's own "open the product" handler.
    const handleSave = (event: React.MouseEvent | React.KeyboardEvent) => {
        event.stopPropagation();
        event.preventDefault();
        if (!hasSlug) return;
        if (onToggle) onToggle(slug as string);
        else toggleFavorite(slug as string);
    };

    return (
        <div
            role={hasSlug ? 'link' : undefined}
            tabIndex={hasSlug ? 0 : undefined}
            aria-label={hasSlug ? product.name : undefined}
            onClick={open}
            onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    open();
                }
            }}
            className={`group block text-left ${hasSlug ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}
        >
            <div className="relative aspect-[3/4] overflow-hidden bg-[#efece5]">
                <OptimizedImage
                    src={imageUrl}
                    fallback={fallbackUrl}
                    alt={product.name}
                    containerClassName="h-full w-full"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                />

                {/* Paper square on the photograph: readable on any image, and the
                    navy fill is the only way a saved piece announces itself. */}
                <button
                    type="button"
                    onClick={handleSave}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') handleSave(event);
                    }}
                    aria-pressed={saved}
                    aria-label={saved ? `Saved. Remove ${product.name}` : `Save ${product.name}`}
                    title={saved ? 'Saved' : 'Save this piece'}
                    className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center border transition-colors duration-300 ${
                        saved
                            ? 'border-[#0d3542] bg-[#0d3542] text-[#f5a81c]'
                            : 'border-[#0d3542]/15 bg-[#faf8f3]/92 text-[#0d3542] hover:border-[#0d3542]/45 hover:bg-[#faf8f3]'
                    }`}
                >
                    <Heart size={15} strokeWidth={1.6} fill={saved ? 'currentColor' : 'none'} />
                </button>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-3">
                <h3 className={`text-[13.5px] leading-[1.4] transition-colors duration-300 ${tone === 'dark' ? 'text-[#faf8f3] group-hover:text-[#d8b58a]' : 'text-[#0d3542] group-hover:text-[#8b6b4d]'}`}>
                    {product.name}
                </h3>
                {isNew ? (
                    <span className={`shrink-0 text-[10px] uppercase tracking-[0.16em] ${tone === 'dark' ? 'text-[#d8b58a]' : 'text-[#8b6b4d]'}`}>New</span>
                ) : null}
            </div>

            {collection ? (
                <p className={`mt-1 text-[10.5px] uppercase tracking-[0.16em] ${tone === 'dark' ? 'text-[#faf8f3]/70' : 'text-[#35505a]/85'}`}>
                    {collection}
                </p>
            ) : null}
        </div>
    );
});

export default ItemCard;