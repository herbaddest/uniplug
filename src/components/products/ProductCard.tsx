'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, MapPin, ImageOff } from 'lucide-react';
import { Product } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useWishlist } from '@/context/wishlist-context';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const saved = isInWishlist(product.id);
  const [imageError, setImageError] = useState(false);

  const primaryImage =
    !imageError && product.images && product.images.length > 0
      ? product.images[0].image_url
      : null;

  const isService =
    product.listing_type === 'service' || product.id.startsWith('serv-');

  // Genuine discount only when verified in listing data
  const hasDiscount = Boolean(
    product.original_price && product.original_price > product.price
  );
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.original_price! - product.price) / product.original_price!) * 100
      )
    : null;

  return (
    <div className="group bg-white border border-[#E3DAC9] rounded-xl overflow-hidden shadow-2xs hover:shadow-xs hover:border-[#D97745] transition-all flex flex-col h-full">
      {/* 1. Image Surface */}
      <div className="relative aspect-4/3 w-full bg-[#F6F1E8]/50 overflow-hidden shrink-0">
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
            <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 gap-1">
              <ImageOff className="w-6 h-6 stroke-1" />
              <span className="text-[10px] text-stone-400">No image</span>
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
          className={`absolute top-2 right-2 p-1.5 rounded-full shadow-2xs transition-colors z-10 ${
            saved
              ? 'bg-[#D97745] text-white'
              : 'bg-white/90 text-stone-600 hover:text-[#D97745]'
          }`}
          aria-label={saved ? 'Remove from saved' : 'Save item'}
        >
          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Status Overlay: Only for genuine Sold / Unavailable state */}
        {product.availability !== 'available' && (
          <div className="absolute inset-0 bg-[#242B32]/75 backdrop-blur-2xs flex items-center justify-center z-10">
            <span className="text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-stone-900 rounded border border-white/20">
              {product.availability === 'sold' ? 'Sold' : 'Unavailable'}
            </span>
          </div>
        )}
      </div>

      {/* 2. Compact Structured Information (Plain text, no neon badge spam) */}
      <div className="p-2.5 sm:p-3 flex flex-col flex-1">
        {/* Subtle Attribute Row: Condition (for products) or Service Tag (for services) */}
        <div className="flex items-center justify-between text-[11px] text-stone-500 mb-1">
          {isService ? (
            <span className="text-[#D97745] font-semibold">Service</span>
          ) : (
            <span className="capitalize">{product.condition || 'Pre-owned'}</span>
          )}

          {hasDiscount && discountPercent && (
            <span className="text-[10px] font-bold text-[#D97745] bg-[#D97745]/10 px-1 py-0.2 rounded">
              -{discountPercent}%
            </span>
          )}
        </div>

        {/* Listing Title (Standardized 2-line height for clean horizontal alignment) */}
        <Link
          href={`/listings/${product.id}`}
          className="text-xs sm:text-sm font-semibold text-[#242B32] group-hover:text-[#D97745] transition-colors line-clamp-2 h-8 sm:h-9 leading-snug mb-2"
          title={product.title}
        >
          {product.title}
        </Link>

        {/* Pricing & Location (Locked to bottom) */}
        <div className="mt-auto pt-1.5 border-t border-stone-100">
          <div className="flex items-baseline gap-1.5">
            {isService && (
              <span className="text-[10px] text-stone-400 font-medium">From</span>
            )}
            <span className="text-sm sm:text-base font-extrabold text-[#D97745] leading-none">
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-[11px] text-stone-400 line-through leading-none">
                {formatCurrency(product.original_price!)}
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center gap-1 text-[11px] text-stone-500 truncate">
            <MapPin className="w-3 h-3 text-[#E5B94B] shrink-0" />
            <span className="truncate">{product.pickup_location}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
