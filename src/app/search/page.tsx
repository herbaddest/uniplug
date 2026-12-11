'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  PackageX,
  ArrowLeft,
} from 'lucide-react';
import { Product, ProductCondition, ProductAvailability, FilterOptions, ListingType } from '@/types';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { canonicalCategorySlug } from '@/lib/data/categories';
import { useCatalog } from '@/context/catalog-context';
import { KENYAN_COUNTIES } from '@/lib/data/counties';
import ProductCard from '@/components/products/ProductCard';

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { categories, subcategories, loading: catalogLoading } = useCatalog();

  // URL state
  const initialQ = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || '';
  const initialSubcategory = searchParams.get('subcategory') || '';
  const initialSort = (searchParams.get('sort') as FilterOptions['sort']) || 'newest';
  const initialMinPrice = searchParams.get('minPrice') || '';
  const initialMaxPrice = searchParams.get('maxPrice') || '';
  const initialType = (searchParams.get('type') as ListingType | 'all') || 'all';

  // Filter States
  const [searchTerm, setSearchTerm] = useState(initialQ);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSubcategory);
  const [selectedCounty, setSelectedCounty] = useState<string>('all');
  const [sortOption, setSortOption] = useState<FilterOptions['sort']>(initialSort);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [selectedConditions, setSelectedConditions] = useState<ProductCondition[]>([]);
  const [selectedAvailability, setSelectedAvailability] = useState<ProductAvailability>('available');
  const [listingType, setListingType] = useState<ListingType | 'all'>(initialType);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 24;
  const category = categories.find((item) => item.id === selectedCategory || item.slug === canonicalCategorySlug(selectedCategory));
  const categoryId = category?.id;
  const subcategoryId = subcategories.find((item) => (!categoryId || item.category_id === categoryId) && (
    item.id === selectedSubcategory || (categoryId && item.slug === selectedSubcategory)
  ))?.id;

  // Sync state if URL changes
  useEffect(() => {
    setSearchTerm(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || '');
    setSelectedSubcategory(searchParams.get('subcategory') || '');
    setMinPrice(searchParams.get('minPrice') || '');
    setMaxPrice(searchParams.get('maxPrice') || '');
    if (searchParams.get('type')) {
      setListingType((searchParams.get('type') as any) || 'all');
    }
    if (searchParams.get('sort')) {
      setSortOption(searchParams.get('sort') as FilterOptions['sort']);
    }
  }, [searchParams]);

  // Load products based on filters
  useEffect(() => {
    const hasCategoryFilter = Boolean(selectedCategory || selectedSubcategory);
    if (hasCategoryFilter && catalogLoading) {
      setLoading(true);
      return;
    }
    if ((selectedCategory && !categoryId) || (selectedSubcategory && !subcategoryId)) {
      setProducts([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function fetchFiltered() {
      setLoading(true);
      const filters: FilterOptions = {
        search: searchTerm,
        category: categoryId,
        subcategory: subcategoryId,
        county: selectedCounty && selectedCounty !== 'all' ? selectedCounty : undefined,
        minPrice: minPrice ? parseInt(minPrice, 10) : undefined,
        maxPrice: maxPrice ? parseInt(maxPrice, 10) : undefined,
        condition: selectedConditions.length > 0 ? selectedConditions : undefined,
        availability: selectedAvailability,
        sort: sortOption,
        listing_type: listingType,
      };

      const result = await MarketplaceService.getProducts(filters, 1, 100);
      if (cancelled) return;
      setProducts(result);
      setCurrentPage(1);
      setLoading(false);
    }

    fetchFiltered();
    return () => { cancelled = true; };
  }, [
    searchTerm,
    selectedCategory,
    selectedSubcategory,
    categoryId,
    subcategoryId,
    catalogLoading,
    selectedCounty,
    minPrice,
    maxPrice,
    selectedConditions,
    selectedAvailability,
    sortOption,
    listingType,
  ]);

  const conditions: ProductCondition[] = [
    'Brand New',
    'Like New',
    'Good',
    'Fair',
    'Refurbished',
  ];

  const handleConditionToggle = (c: ProductCondition) => {
    if (selectedConditions.includes(c)) {
      setSelectedConditions(selectedConditions.filter((item) => item !== c));
    } else {
      setSelectedConditions([...selectedConditions, c]);
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setSelectedSubcategory('');
    setSelectedCounty('all');
    setMinPrice('');
    setMaxPrice('');
    setSelectedConditions([]);
    setSelectedAvailability('available');
    setListingType('all');
    setSortOption('newest');
    router.push('/search');
  };

  const displayedCategories = useMemo(() => {
    if (listingType === 'product') {
      return categories.filter((c) => c.type === 'product' || !c.type);
    }
    if (listingType === 'service') {
      return categories.filter((c) => c.type === 'service');
    }
    return categories;
  }, [categories, listingType]);

  const categoryName = category?.name;

  // Title: category name as title, or search term, or All Listings
  const pageTitle = categoryName || (searchTerm ? `"${searchTerm}"` : 'All Listings');

  // Pagination calculation
  const totalPages = Math.ceil(products.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return products.slice(start, start + pageSize);
  }, [products, currentPage, pageSize]);

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host)) {
      router.back();
    } else {
      router.push('/');
    }
  };

  return (
    <div className="mobile-page mobile-stack mobile-with-bottom-bar w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-5 space-y-4 pb-24 md:pb-8 min-w-0">
      {/* Category Name as Title */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleBack}
          className="p-1 rounded text-stone-600 hover:text-[#242B32] transition-colors"
          title="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-lg sm:text-xl font-bold text-[#242B32]">
          {pageTitle}
        </h1>
        <span className="text-xs text-stone-500 font-normal">
          ({products.length})
        </span>
      </div>

      {/* One Slim Row for All / Products / Services, County, Sort and Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-200 text-xs">
        {/* Type Switcher */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setListingType('all');
              setSelectedCategory('');
            }}
            className={`px-3 py-1 rounded-full font-medium transition-colors ${
              listingType === 'all'
                ? 'bg-[#242B32] text-white font-semibold'
                : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              setListingType('product');
              setSelectedCategory('');
            }}
            className={`px-3 py-1 rounded-full font-medium transition-colors ${
              listingType === 'product'
                ? 'bg-[#242B32] text-white font-semibold'
                : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
            }`}
          >
            Products
          </button>
          <button
            type="button"
            onClick={() => {
              setListingType('service');
              setSelectedCategory('');
            }}
            className={`px-3 py-1 rounded-full font-medium transition-colors ${
              listingType === 'service'
                ? 'bg-[#242B32] text-white font-semibold'
                : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
            }`}
          >
            Services
          </button>
        </div>

        {/* Right Controls: County, Sort, Mobile Filter */}
        <div className="flex items-center gap-2">
          {/* County Filter (Default: All Kenya) */}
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

          {/* Sort Selector */}
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as FilterOptions['sort'])}
            className="bg-white border border-stone-200 text-xs text-stone-700 py-1 px-2 rounded-lg focus:outline-none focus:border-[#D97745]"
          >
            <option value="newest">Newest</option>
            <option value="popular">Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          {/* Filter Drawer Toggle on Mobile */}
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
            className="lg:hidden p-1.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:text-[#D97745]"
            title="Filters"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start max-md:gap-3">
        {/* Left Filter Sidebar (Flat, open layout, no card wrapper!) */}
        <aside
          className={`lg:block ${
            isMobileFilterOpen
              ? 'fixed inset-0 z-50 bg-black/50 p-4 flex justify-end'
              : 'hidden'
          }`}
        >
          <div
            className={`w-full max-w-sm lg:max-w-none space-y-4 ${
              isMobileFilterOpen
                ? 'bg-white p-5 rounded-xl h-full overflow-y-auto'
                : 'pr-4 border-r border-stone-200/60'
            }`}
          >
            {isMobileFilterOpen && (
              <div className="flex items-center justify-between pb-2 border-b border-stone-200 lg:hidden">
                <span className="font-bold text-xs text-[#242B32]">Filters</span>
                <button onClick={() => setIsMobileFilterOpen(false)}>
                  <X className="w-4 h-4 text-stone-500" />
                </button>
              </div>
            )}

            {/* Keyword Search */}
            <div>
              <span className="block text-xs font-semibold text-stone-700 mb-1">
                Keyword
              </span>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. laptop, braids"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs p-1.5 pl-6 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
                <Search className="w-3 h-3 text-stone-400 absolute left-2 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <span className="block text-xs font-semibold text-stone-700 mb-1">
                Category
              </span>
              <div className="space-y-0.5 max-h-48 overflow-y-auto pr-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('')}
                  className={`w-full text-left py-1 px-2 rounded transition-colors flex items-center justify-between ${
                    !selectedCategory
                      ? 'text-[#D97745] font-bold bg-[#F6F1E8]/60'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <span>All Categories</span>
                </button>
                {displayedCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.slug);
                      setSelectedSubcategory('');
                    }}
                    className={`w-full text-left py-1 px-2 rounded transition-colors flex items-center justify-between ${
                      categoryId === cat.id
                        ? 'text-[#D97745] font-bold bg-[#F6F1E8]/60'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span className="text-[10px] text-stone-400">{cat.item_count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Filter (in KSh) */}
            <div>
              <span className="block text-xs font-semibold text-stone-700 mb-1">
                Price Range (KSh)
              </span>
              <div className="grid grid-cols-2 gap-2 mb-1.5">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full text-xs p-1.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full text-xs p-1.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>

              {/* Quick Budget Chips */}
              <div className="flex flex-wrap gap-1">
                {[
                  { label: '< 1k', max: '1000' },
                  { label: '< 3k', max: '3000' },
                  { label: '< 10k', max: '10000' },
                  { label: '< 30k', max: '30000' },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice(b.max);
                    }}
                    className="text-[10px] bg-stone-100 hover:bg-stone-200 text-stone-600 px-2 py-0.5 rounded"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Condition Checkboxes: Products only */}
            {listingType !== 'service' && (
              <div>
                <span className="block text-xs font-semibold text-stone-700 mb-1">
                  Condition (Products)
                </span>
                <div className="space-y-1 text-xs">
                  {conditions.map((cond) => (
                    <label
                      key={cond}
                      className="flex items-center gap-2 text-stone-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedConditions.includes(cond)}
                        onChange={() => handleConditionToggle(cond)}
                        className="rounded text-[#D97745]"
                      />
                      <span>{cond}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Reset */}
            <div className="pt-2 border-t border-stone-200/80">
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-full py-1.5 text-xs text-stone-500 hover:text-red-600 flex items-center justify-center gap-1.5 rounded"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset all filters</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right Column: Listings (2 columns on mobile!) */}
        <main className="mobile-stack lg:col-span-3 space-y-4">
          {/* Active Filter Chips: Only for other active filters (never duplicate search term) */}
          {(selectedCategory ||
            selectedCounty !== 'all' ||
            minPrice ||
            maxPrice ||
            selectedConditions.length > 0 ||
            listingType !== 'all') && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-stone-500 text-[11px]">Filters:</span>

              {listingType !== 'all' && (
                <span className="inline-flex items-center gap-1 bg-stone-100 px-2 py-0.5 rounded text-stone-700 text-[11px]">
                  {listingType === 'service' ? 'Services' : 'Products'}
                  <button onClick={() => setListingType('all')}>
                    <X className="w-3 h-3 text-stone-400" />
                  </button>
                </span>
              )}

              {selectedCounty !== 'all' && (
                <span className="inline-flex items-center gap-1 bg-stone-100 px-2 py-0.5 rounded text-stone-700 text-[11px]">
                  {selectedCounty}
                  <button onClick={() => setSelectedCounty('all')}>
                    <X className="w-3 h-3 text-stone-400" />
                  </button>
                </span>
              )}

              {selectedCategory && (
                <span className="inline-flex items-center gap-1 bg-stone-100 px-2 py-0.5 rounded text-stone-700 text-[11px]">
                  {categoryName || selectedCategory}
                  <button onClick={() => setSelectedCategory('')}>
                    <X className="w-3 h-3 text-stone-400" />
                  </button>
                </span>
              )}

              {(minPrice || maxPrice) && (
                <span className="inline-flex items-center gap-1 bg-stone-100 px-2 py-0.5 rounded text-stone-700 text-[11px]">
                  KSh {minPrice || '0'} - {maxPrice || 'Any'}
                  <button
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice('');
                    }}
                  >
                    <X className="w-3 h-3 text-stone-400" />
                  </button>
                </span>
              )}

              {selectedConditions.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1 bg-stone-100 px-2 py-0.5 rounded text-stone-700 text-[11px]"
                >
                  {c}
                  <button onClick={() => handleConditionToggle(c)}>
                    <X className="w-3 h-3 text-stone-400" />
                  </button>
                </span>
              ))}

              <button
                onClick={handleResetFilters}
                className="text-[11px] font-semibold text-red-600 hover:underline ml-auto"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Grid or Empty */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="animate-pulse bg-stone-100 rounded-lg aspect-3/4"
                />
              ))}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="p-8 text-center max-w-sm mx-auto my-6 space-y-3 max-md:my-3 max-md:p-3">
              <PackageX className="w-8 h-8 text-stone-300 mx-auto" />
              <h3 className="font-semibold text-[#242B32] text-base">
                No results for "{searchTerm || 'your search'}"
              </h3>
              <p className="text-xs text-stone-500">
                Try adjusting your search or browse all categories.
              </p>
              <div className="flex items-center justify-center gap-3 pt-1">
                <>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[#D97745] font-semibold text-xs hover:underline"
                >
                  Reset all filters
                </button>
                <Link
                  href="/categories"
                  className="text-[#D97745] font-semibold text-xs hover:underline"
                >
                  Browse categories
                </Link>
                </>
              </div>
            </div>
          ) : (
            <>
              {/* Listings Grid: 2 columns on mobile, aligned to top */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-start">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-6 border-t border-stone-200">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded border border-stone-200 text-xs text-stone-600 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-7 h-7 rounded text-xs font-bold ${
                        currentPage === page
                          ? 'bg-[#242B32] text-white'
                          : 'bg-white border border-stone-200 text-stone-700'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded border border-stone-200 text-xs text-stone-600 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mobile-page max-w-7xl mx-auto px-4 py-16 text-center text-xs text-stone-500">
          Loading listings...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
