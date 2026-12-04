'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, ImageOff } from 'lucide-react';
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

  const isSold = product.availability === 'sold';

  return (
    <div className="group flex flex-col h-full bg-white transition-all">
      {/* 1. Rounded Photo Surface */}
      <div className="relative aspect-4/3 w-full bg-[#F6F1E8]/60 rounded-lg overflow-hidden shrink-0">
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
              <ImageOff className="w-5 h-5 stroke-1" />
              <span className="text-[10px] text-stone-500">No photo</span>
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
          className={`absolute top-1.5 right-1.5 p-1 rounded-full shadow-2xs transition-colors z-10 ${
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
            <span className="text-white text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 bg-stone-900/90 rounded border border-white/20">
              Sold
            </span>
          </div>
        )}
      </div>

      {/* 2. Plain Text Info (Title, Price, Area/County, Plain Condition) */}
      <div className="pt-2 flex flex-col flex-1">
        {/* Title */}
        <Link
          href={`/listings/${product.id}`}
          className="text-xs sm:text-sm font-semibold text-[#242B32] group-hover:text-[#D97745] transition-colors line-clamp-2 leading-snug mb-1"
          title={product.title}
        >
          {product.title}
        </Link>

        {/* Price in KSh */}
        <div className="flex items-baseline gap-1 mt-auto">
          {product.listing_type === 'service' && (
            <span className="text-[11px] text-stone-500">From</span>
          )}
          <span className="text-sm sm:text-base font-black text-[#D97745] leading-tight">
            {formatCurrency(product.price)}
          </span>
        </div>

        {/* Location (Area, County) as plain text */}
        <p className="text-[11px] text-stone-600 truncate mt-0.5">
          {product.pickup_location}
        </p>

        {/* Condition as plain text (Products only) */}
        {product.condition && product.listing_type !== 'service' && (
          <p className="text-[11px] text-stone-500 mt-0.5">
            {product.condition}
          </p>
        )}
      </div>
    </div>
  );
}
