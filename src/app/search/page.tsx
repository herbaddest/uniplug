'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  PackageX,
  ChevronRight,
  ArrowLeft,
  Package,
  Sparkles,
} from 'lucide-react';
import { Product, ProductCondition, ProductAvailability, FilterOptions, ListingType } from '@/types';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/data/categories';
import ProductCard from '@/components/products/ProductCard';

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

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
  const pageSize = 12;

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
    async function fetchFiltered() {
      setLoading(true);
      const filters: FilterOptions = {
        search: searchTerm,
        category: selectedCategory || undefined,
        subcategory: selectedSubcategory || undefined,
        minPrice: minPrice ? parseInt(minPrice, 10) : undefined,
        maxPrice: maxPrice ? parseInt(maxPrice, 10) : undefined,
        condition: selectedConditions.length > 0 ? selectedConditions : undefined,
        availability: selectedAvailability,
        sort: sortOption,
        listing_type: listingType,
      };

      const result = await MarketplaceService.getProducts(filters);
      setProducts(result);
      setCurrentPage(1);
      setLoading(false);
    }

    fetchFiltered();
  }, [
    searchTerm,
    selectedCategory,
    selectedSubcategory,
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
      return INITIAL_CATEGORIES.filter((c) => c.type === 'product' || !c.type);
    }
    if (listingType === 'service') {
      return INITIAL_CATEGORIES.filter((c) => c.type === 'service');
    }
    return INITIAL_CATEGORIES;
  }, [listingType]);

  // Pagination calculation
  const totalPages = Math.ceil(products.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return products.slice(start, start + pageSize);
  }, [products, currentPage, pageSize]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 sm:py-6">
      {/* Top Breadcrumb & Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors shrink-0"
            title="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-0.5">
              <span>Marketplace</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="font-semibold text-[#242B32]">Search & Discovery</span>
              {selectedCategory && (
                <>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="text-[#D97745] font-semibold">
                    {INITIAL_CATEGORIES.find((c) => c.slug === selectedCategory)?.name || selectedCategory}
                  </span>
                </>
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-[#242B32] tracking-tight">
              {searchTerm ? `Results for "${searchTerm}"` : 'Marketplace Listings & Services'}
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              {products.length} {products.length === 1 ? 'listing' : 'listings'} available
            </p>
          </div>
        </div>

        {/* Sort and Mobile Filter Toggle */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end">
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
            className="lg:hidden flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-[#242B32]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D97745]" />
            <span>Filters</span>
          </button>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-stone-500 hidden sm:inline">Sort:</span>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as FilterOptions['sort'])}
              className="bg-white border border-stone-300 text-xs font-semibold text-[#242B32] py-1.5 px-2.5 rounded-lg focus:outline-none focus:border-[#D97745]"
            >
              <option value="newest">Newest First</option>
              <option value="popular">Most Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Listing Type Switcher (Everything | Products | Services) */}
      <div className="flex items-center gap-1 mb-4 pb-2 border-b border-stone-200/60 overflow-x-auto text-xs font-semibold">
        <button
          type="button"
          onClick={() => {
            setListingType('all');
            setSelectedCategory('');
          }}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            listingType === 'all'
              ? 'bg-[#242B32] text-white font-bold'
              : 'bg-white border border-stone-200 text-stone-600 hover:text-[#242B32]'
          }`}
        >
          All Listings
        </button>

        <button
          type="button"
          onClick={() => {
            setListingType('product');
            setSelectedCategory('');
          }}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
            listingType === 'product'
              ? 'bg-[#242B32] text-white font-bold'
              : 'bg-white border border-stone-200 text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Products</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setListingType('service');
            setSelectedCategory('');
          }}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${
            listingType === 'service'
              ? 'bg-[#242B32] text-white font-bold'
              : 'bg-white border border-stone-200 text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Services & Skills</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Filter Sidebar */}
        <aside
          className={`lg:block ${
            isMobileFilterOpen
              ? 'fixed inset-0 z-50 bg-black/50 p-4 flex justify-end'
              : 'hidden'
          }`}
        >
          <div
            className={`w-full max-w-sm lg:max-w-none bg-white p-4 rounded-xl border border-[#E3DAC9] shadow-2xs space-y-4 ${
              isMobileFilterOpen ? 'h-full overflow-y-auto' : ''
            }`}
          >
            {isMobileFilterOpen && (
              <div className="flex items-center justify-between pb-2 border-b border-stone-200 lg:hidden">
                <span className="font-bold text-xs text-[#242B32]">Refine Filters</span>
                <button onClick={() => setIsMobileFilterOpen(false)}>
                  <X className="w-4 h-4 text-stone-500" />
                </button>
              </div>
            )}

            {/* Keyword Search */}
            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                Keyword
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. laptop, braids, mattress"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs p-2 pl-7 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
                <Search className="w-3 h-3 text-stone-400 absolute left-2 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                Category
              </label>
              <div className="space-y-0.5 max-h-48 overflow-y-auto pr-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('')}
                  className={`w-full text-left py-1 px-2 rounded-lg transition-colors flex items-center justify-between ${
                    !selectedCategory
                      ? 'bg-[#D97745] text-white font-bold'
                      : 'text-stone-700 hover:bg-stone-50'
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
                    className={`w-full text-left py-1 px-2 rounded-lg transition-colors flex items-center justify-between ${
                      selectedCategory === cat.slug
                        ? 'bg-[#D97745] text-white font-bold'
                        : 'text-stone-700 hover:bg-stone-50'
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
              <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                Price Range (KSh)
              </label>
              <div className="grid grid-cols-2 gap-2 mb-2">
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
                <label className="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1">
                  Condition (Products)
                </label>
                <div className="space-y-1">
                  {conditions.map((cond) => (
                    <label
                      key={cond}
                      className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer"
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
            <div className="pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-full py-1.5 text-xs font-semibold text-stone-500 hover:text-red-600 flex items-center justify-center gap-1.5 rounded-lg border border-stone-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right Column: Search Results */}
        <main className="lg:col-span-3 space-y-4">
          {/* Active Filter Tags */}
          {(searchTerm ||
            selectedCategory ||
            minPrice ||
            maxPrice ||
            selectedConditions.length > 0 ||
            listingType !== 'all') && (
            <div className="flex flex-wrap items-center gap-1.5 p-2.5 bg-stone-50 rounded-xl border border-stone-200 text-xs">
              <span className="font-semibold text-stone-500 text-[11px]">Filters:</span>

              {listingType !== 'all' && (
                <span className="inline-flex items-center gap-1 bg-white border border-stone-200 px-2 py-0.5 rounded text-stone-700 text-[11px]">
                  Type: {listingType === 'service' ? 'Services' : 'Products'}
                  <button onClick={() => setListingType('all')}>
                    <X className="w-3 h-3 text-stone-400" />
                  </button>
                </span>
              )}

              {searchTerm && (
                <span className="inline-flex items-center gap-1 bg-white border border-stone-200 px-2 py-0.5 rounded text-stone-700 text-[11px]">
                  "{searchTerm}"
                  <button onClick={() => setSearchTerm('')}>
                    <X className="w-3 h-3 text-stone-400" />
                  </button>
                </span>
              )}

              {selectedCategory && (
                <span className="inline-flex items-center gap-1 bg-white border border-stone-200 px-2 py-0.5 rounded text-stone-700 text-[11px]">
                  {INITIAL_CATEGORIES.find((c) => c.slug === selectedCategory)?.name || selectedCategory}
                  <button onClick={() => setSelectedCategory('')}>
                    <X className="w-3 h-3 text-stone-400" />
                  </button>
                </span>
              )}

              {(minPrice || maxPrice) && (
                <span className="inline-flex items-center gap-1 bg-white border border-stone-200 px-2 py-0.5 rounded text-stone-700 text-[11px]">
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

              <button
                onClick={handleResetFilters}
                className="text-[11px] font-bold text-red-600 hover:underline ml-auto"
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
                  className="animate-pulse bg-white border border-stone-200 rounded-xl aspect-3/4"
                />
              ))}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="bg-white border border-[#E3DAC9] rounded-2xl p-8 text-center max-w-md mx-auto my-6 space-y-3">
              <PackageX className="w-10 h-10 text-stone-300 mx-auto" />
              <h3 className="font-bold text-stone-800 text-sm">No matching listings found</h3>
              <p className="text-xs text-stone-500">
                Try clearing price filters or searching for broader terms.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-block bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-4 py-2 rounded-lg"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {/* Product Grid Density */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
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
                          ? 'bg-[#D97745] text-white'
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
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-stone-500">
          Loading search results...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
