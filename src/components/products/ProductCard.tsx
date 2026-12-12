'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, ImageOff } from 'lucide-react';
import { Product } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useWishlist } from '@/context/wishlist-context';
import { getImageUrl } from '@/lib/r2/client';

interface ProductCardProps {
  product: Product;
  showMobileNegotiable?: boolean;
  className?: string;
}

export default function ProductCard({ product, showMobileNegotiable, className = '' }: ProductCardProps) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const saved = isInWishlist(product.id);
  const [imageError, setImageError] = useState(false);

  const primaryImage =
    !imageError && product.images && product.images.length > 0
      ? getImageUrl(product.images[0])
      : null;

  const isSold = product.availability === 'sold';
  const locationText =
    product.area && product.county
      ? `${product.area}, ${product.county}`
      : product.county || product.area || 'Kenya';

  return (
    <div className={`group w-full min-w-0 text-left ${className}`}>
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#F6F1E8]">
        <Link href={`/listings/${product.id}`} className="block w-full h-full">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.title}
              onError={() => setImageError(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 gap-1 bg-stone-100">
              <ImageOff className="w-6 h-6 stroke-1 text-stone-400" />
              <span className="text-[11px] text-stone-500 font-medium">No photo</span>
            </div>
          )}
        </Link>

        {/* Favorite Icon */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`absolute top-1.5 right-1.5 p-1.5 rounded-full shadow-2xs transition-colors z-10 ${
            saved
              ? 'bg-[#D97745] text-white'
              : 'bg-white/90 text-stone-600 hover:text-[#D97745]'
          }`}
          aria-label={saved ? 'Remove from saved' : 'Save item'}
        >
          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Show "Sold" ONLY when relevant */}
        {isSold && (
          <div className="absolute inset-0 bg-[#242B32]/70 backdrop-blur-2xs flex items-center justify-center z-10">
            <span className="text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-stone-900/90 rounded border border-white/20">
              Sold
            </span>
          </div>
        )}
      </div>

      {/* Details directly under photo with tight spacing */}
      <div className="pt-1.5 space-y-0.5 max-md:pt-1">
        <Link
          href={`/listings/${product.id}`}
          className="line-clamp-1 break-words text-sm font-semibold leading-snug text-[#242B32] transition-colors group-hover:text-[#D97745] max-md:text-[12px] max-md:font-normal md:line-clamp-2"
          title={product.title}
        >
          {product.title}
        </Link>

        {/* Price in KSh */}
        <p className="text-[14px] font-bold leading-tight text-[#D97745] md:text-sm md:font-black">
          {product.listing_type === 'service' && (
            <span className="text-[11px] font-normal text-stone-600 mr-1">From</span>
          )}
          {formatCurrency(product.price)}
          {showMobileNegotiable && product.is_negotiable && (
            <span className="ml-1.5 inline-block whitespace-nowrap text-[11px] font-medium text-brand-orange md:hidden">Negotiable</span>
          )}
        </p>

        <div className="mobile-secondary flex items-baseline gap-1 text-xs leading-tight text-stone-600 md:block md:space-y-0.5 md:text-[11px]">
          <span className="min-w-0 truncate md:block" title={locationText}>{locationText}</span>
          {product.condition && product.listing_type !== 'service' && (
            <span className="shrink-0 whitespace-nowrap md:block md:text-stone-500">
              <span aria-hidden="true" className="mr-1 md:hidden">·</span>
              {product.condition}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
