'use client';

import React from 'react';
import Link from 'next/link';
import { PackageX } from 'lucide-react';
import { Product } from '@/types';
import ProductCard from './ProductCard';

interface ProductGridProps {
  products: Product[];
  title?: string;
  subtitle?: string;
  viewAllLink?: string;
  emptyTitle?: string;
  emptyMessage?: string;
}

export default function ProductGrid({
  products,
  title,
  subtitle,
  viewAllLink,
  emptyTitle = 'No listings found',
  emptyMessage = 'There are no items matching this criteria yet. Check back soon or be the first to post a listing!',
}: ProductGridProps) {
  return (
    <section className="w-full max-w-full min-w-0">
      {/* Header if title provided */}
      {title && (
        <div className="flex items-center justify-between mb-3 pb-1.5 border-b border-stone-200/80">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#242B32] tracking-tight">
              {title}
            </h3>
            {subtitle && <p className="text-[11px] text-stone-600">{subtitle}</p>}
          </div>
          {viewAllLink && (
            <Link
              href={viewAllLink}
              className="text-xs font-semibold text-[#D97745] hover:underline"
            >
              See all →
            </Link>
          )}
        </div>
      )}

      {/* Grid or Empty State */}
      {products.length === 0 ? (
        <div className="p-6 text-center max-w-sm mx-auto my-2 space-y-1 text-xs text-stone-600">
          <PackageX className="w-8 h-8 text-stone-400 mx-auto mb-1" />
          <h4 className="font-semibold text-stone-800 text-sm">{emptyTitle}</h4>
          <p className="leading-relaxed">{emptyMessage}</p>
        </div>
      ) : (
        <div className="w-full max-w-full min-w-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 items-start">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
