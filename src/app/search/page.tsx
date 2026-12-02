'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  PackageX,
  Tag,
  ChevronRight,
  ArrowLeft,
  Star,
} from 'lucide-react';
import { Product, ProductCondition, ProductAvailability, FilterOptions } from '@/types';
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
  const initialBusiness = searchParams.get('business') === 'true';

  // Filter States
  const [searchTerm, setSearchTerm] = useState(initialQ);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSubcategory);
  const [sortOption, setSortOption] = useState<FilterOptions['sort']>(initialSort);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [selectedConditions, setSelectedConditions] = useState<ProductCondition[]>([]);
  const [selectedAvailability, setSelectedAvailability] = useState<ProductAvailability>('available');
  const [isStudentBizOnly, setIsStudentBizOnly] = useState(initialBusiness);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  // Sync state if URL changes
  useEffect(() => {
    setSearchTerm(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || '');
    setSelectedSubcategory(searchParams.get('subcategory') || '');
    setMinPrice(searchParams.get('minPrice') || '');
    setMaxPrice(searchParams.get('maxPrice') || '');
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
        is_student_business: isStudentBizOnly ? true : undefined,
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
    isStudentBizOnly,
  ]);

  // Conditions list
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
    setIsStudentBizOnly(false);
    setSortOption('newest');
    router.push('/search');
  };

  // Pagination calculation
  const totalPages = Math.ceil(products.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return products.slice(start, start + pageSize);
  }, [products, currentPage, pageSize]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Top Breadcrumb & Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors shrink-0"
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
            <h1 className="text-xl sm:text-2xl font-black text-[#242B32] tracking-tight">
              {searchTerm ? `Results for "${searchTerm}"` : 'All Campus Listings'}
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              {products.length} {products.length === 1 ? 'item' : 'items'} found on campus
            </p>
          </div>
        </div>

        {/* Sort and Mobile Filter Toggle */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end">
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(!isMobileFilterOpen)}
            className="lg:hidden flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border border-stone-300 bg-white text-[#242B32]"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#D97745]" />
            <span>Filters ({selectedConditions.length + (selectedCategory ? 1 : 0) + (minPrice || maxPrice ? 1 : 0)})</span>
          </button>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-stone-500 hidden sm:inline">Sort by:</span>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as FilterOptions['sort'])}
              className="bg-white border border-stone-300 text-xs font-semibold text-[#242B32] py-2 px-3 rounded-lg focus:outline-none focus:border-[#D97745]"
            >
              <option value="newest">Newest First</option>
              <option value="rating">Highest Rated Sellers ★</option>
              <option value="popular">Most Popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Filter Sidebar (Desktop & Mobile Drawer) */}
        <aside
          className={`lg:block ${
            isMobileFilterOpen
              ? 'fixed inset-0 z-50 bg-black/50 p-4 flex justify-end'
              : 'hidden'
          }`}
        >
          <div
            className={`w-full max-w-sm lg:max-w-none bg-white p-5 rounded-2xl border border-[#E3DAC9] shadow-xs space-y-6 ${
              isMobileFilterOpen ? 'h-full overflow-y-auto' : ''
            }`}
          >
            {/* Mobile Close Bar */}
            {isMobileFilterOpen && (
              <div className="flex items-center justify-between pb-3 border-b border-stone-200 lg:hidden">
                <span className="font-bold text-sm text-[#242B32]">Refine Search</span>
                <button
                  onClick={() => setIsMobileFilterOpen(false)}
                  className="p-1 rounded text-stone-500 hover:text-stone-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Keyword Search Input */}
            <div>
              <label className="block text-xs font-bold text-[#242B32] mb-1.5 uppercase tracking-wider">
                Keyword
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Dell, mattress, kettle"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs p-2.5 pl-8 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-xs font-bold text-[#242B32] mb-1.5 uppercase tracking-wider">
                Category
              </label>
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('');
                    setSelectedSubcategory('');
                  }}
                  className={`w-full text-left text-xs py-1.5 px-2 rounded-lg transition-colors flex items-center justify-between ${
                    !selectedCategory
                      ? 'bg-[#D97745] text-white font-bold'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span>All Categories</span>
                </button>
                {INITIAL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.slug);
                      setSelectedSubcategory('');
                    }}
                    className={`w-full text-left text-xs py-1.5 px-2 rounded-lg transition-colors flex items-center justify-between ${
                      selectedCategory === cat.slug
                        ? 'bg-[#D97745] text-white font-bold'
                        : 'text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className="text-[10px] opacity-75">{cat.item_count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Filter (in KSh) */}
            <div>
              <label className="block text-xs font-bold text-[#242B32] mb-1.5 uppercase tracking-wider">
                Price Range (KSh)
              </label>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <input
                  type="number"
                  placeholder="Min KSh"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
                <input
                  type="number"
                  placeholder="Max KSh"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>

              {/* Quick Budget Tags */}
              <div className="flex flex-wrap gap-1">
                {[
                  { label: 'Under 1k', max: '1000' },
                  { label: 'Under 3k', max: '3000' },
                  { label: 'Under 10k', max: '10000' },
                  { label: 'Under 30k', max: '30000' },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice(b.max);
                    }}
                    className="text-[10px] font-semibold bg-stone-100 hover:bg-[#F6F1E8] hover:text-[#D97745] text-stone-700 px-2 py-1 rounded transition-colors"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Condition Checkboxes */}
            <div>
              <label className="block text-xs font-bold text-[#242B32] mb-2 uppercase tracking-wider">
                Item Condition
              </label>
              <div className="space-y-1.5">
                {conditions.map((cond) => (
                  <label
                    key={cond}
                    className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer hover:text-stone-900"
                  >
                    <input
                      type="checkbox"
                      checked={selectedConditions.includes(cond)}
                      onChange={() => handleConditionToggle(cond)}
                      className="rounded text-[#D97745] focus:ring-[#D97745]"
                    />
                    <span>{cond}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Student Business Filter */}
            <div className="pt-2 border-t border-stone-100">
              <label className="flex items-center gap-2 text-xs font-bold text-[#242B32] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isStudentBizOnly}
                  onChange={(e) => setIsStudentBizOnly(e.target.checked)}
                  className="rounded text-[#D97745] focus:ring-[#D97745]"
                />
                <span className="flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-[#E5B94B]" />
                  Student Businesses Only
                </span>
              </label>
            </div>

            {/* Reset Filters Action */}
            <div className="pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-full py-2 px-3 text-xs font-semibold text-stone-600 hover:text-red-600 flex items-center justify-center gap-1.5 hover:bg-stone-50 rounded-lg transition-colors border border-stone-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Filters</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right Product Grid */}
        <main className="lg:col-span-3 space-y-6">
          {/* Active Filter Tags */}
          {(searchTerm ||
            selectedCategory ||
            minPrice ||
            maxPrice ||
            selectedConditions.length > 0 ||
            isStudentBizOnly) && (
            <div className="flex flex-wrap items-center gap-2 p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs">
              <span className="font-bold text-stone-600 text-[11px] uppercase">
                Active Filters:
              </span>

              {searchTerm && (
                <span className="inline-flex items-center gap-1 bg-white border border-stone-200 px-2 py-0.5 rounded-full text-stone-700">
                  Keyword: {searchTerm}
                  <button onClick={() => setSearchTerm('')}>
                    <X className="w-3 h-3 text-stone-400 hover:text-stone-800" />
                  </button>
                </span>
              )}

              {selectedCategory && (
                <span className="inline-flex items-center gap-1 bg-white border border-stone-200 px-2 py-0.5 rounded-full text-stone-700">
                  Category: {INITIAL_CATEGORIES.find((c) => c.slug === selectedCategory)?.name || selectedCategory}
                  <button onClick={() => setSelectedCategory('')}>
                    <X className="w-3 h-3 text-stone-400 hover:text-stone-800" />
                  </button>
                </span>
              )}

              {(minPrice || maxPrice) && (
                <span className="inline-flex items-center gap-1 bg-white border border-stone-200 px-2 py-0.5 rounded-full text-stone-700">
                  Price: KSh {minPrice || '0'} - {maxPrice || 'Any'}
                  <button
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice('');
                    }}
                  >
                    <X className="w-3 h-3 text-stone-400 hover:text-stone-800" />
                  </button>
                </span>
              )}

              {selectedConditions.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1 bg-white border border-stone-200 px-2 py-0.5 rounded-full text-stone-700"
                >
                  Condition: {c}
                  <button onClick={() => handleConditionToggle(c)}>
                    <X className="w-3 h-3 text-stone-400 hover:text-stone-800" />
                  </button>
                </span>
              ))}

              <button
                onClick={handleResetFilters}
                className="text-[11px] font-bold text-red-600 hover:underline ml-auto"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Product Grid or Empty State */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="animate-pulse bg-white border border-stone-200 rounded-xl aspect-3/4"
                />
              ))}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="bg-white border border-[#E3DAC9] rounded-2xl p-10 text-center max-w-lg mx-auto my-8">
              <PackageX className="w-12 h-12 text-stone-400 mx-auto mb-3" />
              <h3 className="font-bold text-stone-800 text-lg mb-1">
                No matching campus listings found
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed mb-6">
                Try expanding your search terms, removing price filters, or exploring other campus categories.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold px-4 py-2 rounded-lg"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/sell')}
                  className="bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-4 py-2 rounded-lg"
                >
                  Sell This Item on Campus
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-8 border-t border-stone-200">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-600 disabled:opacity-40 hover:bg-stone-50"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition-colors ${
                        currentPage === page
                          ? 'bg-[#D97745] text-white'
                          : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-600 disabled:opacity-40 hover:bg-stone-50"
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
          Loading campus search...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
