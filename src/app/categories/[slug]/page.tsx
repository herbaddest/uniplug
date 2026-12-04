import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/data/categories';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductGrid from '@/components/products/ProductGrid';

interface Props {
  params: {
    slug: string;
  };
}

export default async function CategoryPage({ params }: Props) {
  const category = INITIAL_CATEGORIES.find((c) => c.slug === params.slug);
  if (!category) {
    notFound();
  }

  const subcategories = INITIAL_SUBCATEGORIES.filter((s) => s.category_id === category.id);
  const products = await MarketplaceService.getProducts({ category: category.slug });

  return (
    <div className="max-w-7xl mx-auto px-4 py-3 sm:py-5 space-y-4">
      {/* Category Name as Title with Back Button (No breadcrumbs, no boxed intro panel) */}
      <div className="flex items-center gap-3 pb-2 border-b border-stone-200">
        <Link
          href="/categories"
          className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors"
          title="Back to Categories"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#242B32]">
            {category.name}
          </h1>
          <p className="text-xs text-stone-500">
            {products.length} {products.length === 1 ? 'listing' : 'listings'} available
          </p>
        </div>
      </div>

      {/* Subcategories Scroll Row */}
      {subcategories.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-xs">
          <span className="text-stone-500 font-medium shrink-0">Subcategories:</span>
          {subcategories.map((sub) => (
            <Link
              key={sub.id}
              href={`/search?category=${category.slug}&subcategory=${sub.slug}`}
              className="px-2.5 py-1 rounded-full bg-white border border-stone-200 text-stone-700 hover:border-[#D97745] hover:text-[#D97745] transition-colors whitespace-nowrap shrink-0"
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      {/* Listings Grid (2 columns on mobile, flat and open) */}
      <ProductGrid
        products={products}
        emptyTitle={`No listings yet in ${category.name}`}
        emptyMessage={`Be the first to post in ${category.name}!`}
      />
    </div>
  );
}
