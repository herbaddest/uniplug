'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { canonicalCategorySlug } from '@/lib/data/categories';
import { useCatalog } from '@/context/catalog-context';
import { KENYAN_COUNTIES } from '@/lib/data/counties';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { Product, FilterOptions } from '@/types';
import ProductGrid from '@/components/products/ProductGrid';

export default function CategoryDetailPage() {
  const router = useRouter();
  const { slug } = useParams<{ slug: string }>();
  const { categories, subcategories: allSubcategories, loading: catalogLoading, error: catalogError } = useCatalog();
  const category = categories.find((item) => item.slug === canonicalCategorySlug(slug));
  const categoryId = category?.id;

  const [selectedSub, setSelectedSub] = useState<string>('');
  const [selectedCounty, setSelectedCounty] = useState<string>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [negotiableOnly, setNegotiableOnly] = useState(false);
  const [sortOption, setSortOption] = useState<FilterOptions['sort']>('newest');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const subcategories = allSubcategories.filter((subcategory) => subcategory.category_id === categoryId);

  useEffect(() => {
    let cancelled = false;
    async function loadCategoryProducts() {
      if (!categoryId) return;
      setLoading(true);

      const items = await MarketplaceService.getProducts({
        category: categoryId,
        subcategory: allSubcategories.some((item) => item.id === selectedSub && item.category_id === categoryId) ? selectedSub : undefined,
        county: selectedCounty !== 'all' ? selectedCounty : undefined,
        minPrice: minPrice ? parseInt(minPrice) : undefined,
        maxPrice: maxPrice ? parseInt(maxPrice) : undefined,
        negotiable: negotiableOnly || undefined,
        sort: sortOption,
      });

      if (cancelled) return;
      setProducts(items);
      setLoading(false);
    }

    loadCategoryProducts();
    return () => { cancelled = true; };
  }, [categoryId, allSubcategories, selectedSub, selectedCounty, sortOption, minPrice, maxPrice, negotiableOnly]);

  if (catalogLoading || catalogError) {
    return <p className="p-8 text-center text-xs">{catalogLoading ? 'Loading category…' : 'Could not load this category. Refresh and try again.'}</p>;
  }

  if (!category) {
    return (
      <div className="mobile-page max-w-7xl mx-auto px-4 py-12 text-center text-xs text-stone-600">
        <p className="mb-3">Category not found.</p>
        <Link href="/categories" className="font-bold text-[#D97745] hover:underline">
          Browse All Categories
        </Link>
      </div>
    );
  }

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host)) {
      router.back();
    } else {
      router.push('/categories');
    }
  };

  return (
    <div className="mobile-page mobile-stack mobile-with-bottom-bar w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-5 space-y-4 pb-24 md:pb-8 min-w-0">
      {/* 1. Header: Back Arrow, Category Name and Count */}
      <div className="flex items-center gap-2.5 pb-2 border-b border-stone-200">
        <button
          type="button"
          onClick={handleBack}
          className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors shrink-0"
          title="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-lg sm:text-xl font-bold text-[#242B32]">
          {category.name}
        </h1>
        <span className="text-xs text-stone-500 font-normal">
          ({products.length})
        </span>
      </div>

      {/* 2. Subcategories as one horizontal scroll row */}
      {subcategories.length > 0 && (
        <div className="w-full max-w-full min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSelectedSub('')}
            className={`px-3 py-1 rounded-full border transition-colors whitespace-nowrap shrink-0 text-xs font-semibold ${
              !selectedSub
                ? 'bg-[#242B32] text-white border-[#242B32]'
                : 'bg-white border-stone-200 text-stone-700 hover:border-[#D97745]'
            }`}
          >
            All
          </button>
          {subcategories.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSelectedSub(selectedSub === sub.slug ? '' : sub.slug)}
              className={`px-3 py-1 rounded-full border transition-colors whitespace-nowrap shrink-0 text-xs font-semibold ${
                selectedSub === sub.slug
                  ? 'bg-[#242B32] text-white border-[#242B32]'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-[#D97745]'
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* 3. County and Sort Controls */}
      <div className="flex items-center justify-between gap-2 py-2 border-b border-stone-200 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="text-stone-500 font-medium">County:</span>
          <select
            value={selectedCounty}
            onChange={(e) => setSelectedCounty(e.target.value)}
            className="bg-white border border-stone-200 text-xs text-stone-700 py-1 px-2 rounded-lg focus:outline-none focus:border-[#D97745]"
          >
            <option value="all">All Kenya</option>
            {KENYAN_COUNTIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-stone-500 font-medium">Sort:</span>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              placeholder="Min KSh"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-20 text-xs p-1.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
            <span className="text-stone-400">-</span>
            <input
              type="number"
              placeholder="Max KSh"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-20 text-xs p-1.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
            <label className="flex items-center gap-1 cursor-pointer text-[11px] text-stone-600 select-none ml-1">
              <input
                type="checkbox"
                checked={negotiableOnly}
                onChange={(e) => setNegotiableOnly(e.target.checked)}
                className="rounded text-[#D97745] w-3 h-3"
              />
              Negotiable
            </label>
          </div>

          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as FilterOptions['sort'])}
            className="bg-white border border-stone-200 text-xs text-stone-700 py-1 px-2 rounded-lg focus:outline-none focus:border-[#D97745]"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popular">Popular</option>
          </select>
        </div>
      </div>

      {/* 4. Same 2-column listing grid as Home */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse bg-stone-100 rounded-lg aspect-square" />
          ))}
        </div>
      ) : (
        <ProductGrid
          products={products}
          emptyTitle={`No listings yet in ${category.name}`}
          emptyMessage={`Check back soon or explore other categories.`}
        />
      )}
    </div>
  );
}
