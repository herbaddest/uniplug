import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, ArrowLeft } from 'lucide-react';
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
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Back Button & Breadcrumb */}
      <div className="flex items-center gap-3">
        <Link
          href="/categories"
          className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors"
          title="Back to Categories"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-1.5 text-xs text-stone-500">
          <Link href="/" className="hover:text-[#D97745]">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/categories" className="hover:text-[#D97745]">Categories</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-[#242B32]">{category.name}</span>
        </div>
      </div>

      {/* Category Hero */}
      <div className="bg-[#FAF8F5] border border-[#E3DAC9] rounded-2xl p-6 sm:p-8">
        <h1 className="text-2xl sm:text-3xl font-black text-[#242B32] mb-2">
          {category.name}
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 max-w-2xl mb-4">
          {category.description}
        </p>

        {/* Subcategories tags */}
        {subcategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-200">
            <span className="text-xs font-bold text-stone-600">Subcategories:</span>
            {subcategories.map((sub) => (
              <Link
                key={sub.id}
                href={`/search?category=${category.slug}&subcategory=${sub.slug}`}
                className="text-xs px-3 py-1 rounded-full bg-white border border-stone-200 text-[#242B32] hover:border-[#D97745] hover:text-[#D97745] transition-colors"
              >
                {sub.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Products Grid */}
      <ProductGrid
        title={`All ${category.name} Listings (${products.length})`}
        subtitle="Current active items from students across campus"
        products={products}
        emptyTitle={`No listings yet in ${category.name}`}
        emptyMessage={`Be the first student to post an item in ${category.name}!`}
      />
    </div>
  );
}
