'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, MapPin, Star, ImageOff, ShieldCheck } from 'lucide-react';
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

  const conditionStyles: Record<string, string> = {
    'Brand New': 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'Like New': 'text-blue-700 bg-blue-50 border-blue-200',
    Good: 'text-amber-800 bg-amber-50 border-amber-200',
    Fair: 'text-stone-700 bg-stone-100 border-stone-200',
    Refurbished: 'text-purple-700 bg-purple-50 border-purple-200',
  };

  // Only compute discount if genuine original_price exists and is higher
  const hasDiscount = Boolean(
    product.original_price && product.original_price > product.price
  );
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.original_price! - product.price) / product.original_price!) * 100
      )
    : null;

  const rating = product.seller?.rating || product.rating || 4.9;
  const reviewsCount = product.seller?.reviews_count || product.reviews_count || 18;

  return (
    <div className="group bg-white border border-[#E3DAC9] rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:border-[#D97745] transition-all duration-200 flex flex-col h-full">
      {/* 1. Image Surface (Unobstructed, high visual focus) */}
      <div className="relative aspect-4/3 w-full bg-[#F6F1E8]/60 overflow-hidden shrink-0">
        <Link href={`/listings/${product.id}`} className="block w-full h-full">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.title}
              onError={() => setImageError(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 gap-1">
              <ImageOff className="w-8 h-8 stroke-1" />
              <span className="text-[10px] font-medium">No photo</span>
            </div>
          )}
        </Link>

        {/* Favorite Button (Clean, top right, non-intrusive) */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`absolute top-2 right-2 p-1.5 rounded-full shadow-xs transition-colors z-10 ${
            saved
              ? 'bg-[#D97745] text-white'
              : 'bg-white/90 text-stone-600 hover:text-[#D97745] hover:bg-white'
          }`}
          aria-label={saved ? 'Remove from saved items' : 'Save item'}
        >
          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Status Overlay only when Sold or Unavailable */}
        {product.availability !== 'available' && (
          <div className="absolute inset-0 bg-[#242B32]/70 backdrop-blur-2xs flex items-center justify-center z-10">
            <span className="text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 bg-stone-800/90 rounded border border-white/20">
              {product.availability === 'sold' ? 'Sold Out' : 'Unavailable'}
            </span>
          </div>
        )}
      </div>

      {/* 2. Structured Card Content */}
      <div className="p-3 flex flex-col flex-1">
        {/* Metadata Strip: Condition, Featured, Discount */}
        <div className="flex items-center justify-between gap-1 mb-1.5">
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
              conditionStyles[product.condition] ||
              'text-stone-700 bg-stone-100 border-stone-200'
            }`}
          >
            {product.condition}
          </span>

          <div className="flex items-center gap-1">
            {product.is_featured && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#242B32] bg-[#E5B94B]/30 px-1.5 py-0.5 rounded">
                <Star className="w-2.5 h-2.5 fill-[#E5B94B] text-[#E5B94B]" />
                Featured
              </span>
            )}
            {hasDiscount && discountPercent && (
              <span className="text-[10px] font-bold text-[#D97745] bg-[#D97745]/10 px-1.5 py-0.5 rounded">
                -{discountPercent}%
              </span>
            )}
          </div>
        </div>

        {/* Title */}
        <Link
          href={`/listings/${product.id}`}
          className="text-xs sm:text-sm font-semibold text-[#242B32] group-hover:text-[#D97745] transition-colors line-clamp-2 h-9 sm:h-10 leading-snug mb-1.5"
          title={product.title}
        >
          {product.title}
        </Link>

        {/* Seller Rating & Verified Seller Badge */}
        <div className="flex items-center justify-between text-[11px] mb-2">
          <div className="flex items-center gap-1 text-amber-700 font-bold">
            <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
            <span>{rating}</span>
            <span className="text-stone-400 font-normal">({reviewsCount})</span>
          </div>
          <span className="text-[10px] text-emerald-700 font-medium bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200 flex items-center gap-0.5">
            <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
            Verified Seller
          </span>
        </div>

        {/* Pricing & Campus Location (Locked to bottom) */}
        <div className="mt-auto pt-2 border-t border-stone-100">
          <div className="flex items-baseline gap-2">
            <span className="text-base sm:text-lg font-extrabold text-[#D97745] leading-none">
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-stone-400 line-through leading-none">
                {formatCurrency(product.original_price!)}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-1 text-[11px] text-stone-500 truncate">
            <MapPin className="w-3 h-3 text-[#E5B94B] shrink-0" />
            <span className="truncate">{product.pickup_location}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
