import React, { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import OptimizedImage from '../../common/OptimizedImage.jsx';
import { Product } from '../../../types';

interface ItemCardProps {
    product: Product;
}

/**
 * Catalogue tile: photograph, then the name set underneath it. No price is
 * shown in the storefront, matching the rest of the house (enquiries go
 * through an appointment).
 */
const ItemCard: React.FC<ItemCardProps> = memo(({ product }) => {
    const navigate = useNavigate();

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
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-3">
                <h3 className="text-[13.5px] leading-[1.4] text-[#0d3542] transition-colors duration-300 group-hover:text-[#8b6b4d]">
                    {product.name}
                </h3>
                {isNew ? (
                    <span className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-[#8b6b4d]">New</span>
                ) : null}
            </div>

            {collection ? (
                <p className="mt-1 text-[10.5px] uppercase tracking-[0.16em] text-[#35505a]/85">
                    {collection}
                </p>
            ) : null}
        </div>
    );
});

export default ItemCard;