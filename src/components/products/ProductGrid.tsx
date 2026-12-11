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
        <div className="mb-2 flex items-center justify-between gap-2 border-b border-stone-200/80 pb-1.5 max-md:mb-1.5 max-md:pb-1 md:mb-3">
          <div>
            <h3 className="text-base font-semibold text-[#242B32]">
              {title}
            </h3>
            {subtitle && <p className="text-[11px] text-stone-600">{subtitle}</p>}
          </div>
          {viewAllLink && (
            <Link
              href={viewAllLink}
              className="shrink-0 text-xs font-semibold text-[#D97745] hover:underline"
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
        <div className="grid w-full min-w-0 grid-cols-2 items-start gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-4 lg:gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
