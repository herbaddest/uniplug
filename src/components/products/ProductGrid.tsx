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
  emptyTitle = 'No products found',
  emptyMessage = 'There are no listings matching this criteria yet. Check back soon or be the first student to post!',
}: ProductGridProps) {
  return (
    <section className="w-full">
      {/* Header if title provided */}
      {title && (
        <div className="flex items-end justify-between mb-4 pb-2 border-b border-stone-200">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-[#242B32] tracking-tight">
              {title}
            </h3>
            {subtitle && <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>}
          </div>
          {viewAllLink && (
            <Link
              href={viewAllLink}
              className="text-xs sm:text-sm font-semibold text-[#D97745] hover:text-[#C26332] hover:underline"
            >
              See all →
            </Link>
          )}
        </div>
      )}

      {/* Grid or Empty State */}
      {products.length === 0 ? (
        <div className="bg-white border border-[#E3DAC9] rounded-xl p-8 sm:p-12 text-center max-w-md mx-auto my-6">
          <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center mx-auto mb-3 text-stone-400">
            <PackageX className="w-6 h-6" />
          </div>
          <h4 className="font-bold text-stone-800 text-base mb-1">{emptyTitle}</h4>
          <p className="text-xs text-stone-500 leading-relaxed mb-5">{emptyMessage}</p>
          <Link
            href="/sell"
            className="inline-block bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors"
          >
            Post a Listing Free
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
