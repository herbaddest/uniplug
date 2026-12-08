'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Smartphone,
  Laptop,
  BookOpen,
  Shirt,
  Home,
  Armchair,
  Tv,
  Package,
  Scissors,
  Sparkles,
  Camera,
  Wrench,
  GraduationCap,
  Paintbrush,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { Category } from '@/types';

const iconMap: Record<string, React.ElementType> = {
  Smartphone,
  Laptop,
  BookOpen,
  Shirt,
  Home,
  Armchair,
  Tv,
  Package,
  Scissors,
  Sparkles,
  Camera,
  Wrench,
  GraduationCap,
  Paintbrush,
};

export default function CategoriesPage() {
  const [filterType, setFilterType] = useState<'all' | 'product' | 'service'>('all');
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);

  useEffect(() => {
    async function load() {
      const cats = await MarketplaceService.getCategories();
      setCategories(cats);
    }
    load();
  }, []);

  const filteredCategories = categories.filter((cat) => {
    if (filterType === 'all') return true;
    return cat.type === filterType;
  });

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 pb-24 md:pb-8 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors shrink-0"
            title="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-lg sm:text-xl font-bold text-[#242B32]">
            Categories
          </h1>
        </div>

        {/* Type Filter Tabs: All, Products, Services */}
        <div className="flex items-center gap-1 text-xs">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1 rounded-full font-semibold transition-colors ${
              filterType === 'all'
                ? 'bg-[#242B32] text-white'
                : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilterType('product')}
            className={`px-3 py-1 rounded-full font-semibold transition-colors ${
              filterType === 'product'
                ? 'bg-[#242B32] text-white'
                : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
            }`}
          >
            Products
          </button>
          <button
            type="button"
            onClick={() => setFilterType('service')}
            className={`px-3 py-1 rounded-full font-semibold transition-colors ${
              filterType === 'service'
                ? 'bg-[#242B32] text-white'
                : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
            }`}
          >
            Services
          </button>
        </div>
      </div>

      {/* Responsive: 1-col list on mobile, 2-3 col grid on tablet & desktop */}
      <div className="divide-y divide-stone-200/80 sm:divide-y-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-3">
        {filteredCategories.map((cat) => {
          const Icon = iconMap[cat.icon] || Package;
          const count = cat.item_count || 0;
          const countLabel = count > 0 ? (cat.type === 'service' ? `${count} ${count === 1 ? 'service' : 'services'}` : `${count} ${count === 1 ? 'item' : 'items'}`) : '0 listings';

          return (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="py-3 sm:p-3 sm:border sm:border-stone-200/80 sm:rounded-xl sm:bg-white flex items-center justify-between group hover:bg-[#FAF8F5] px-1 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#F6F1E8] text-[#D97745] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-semibold text-[#242B32] group-hover:text-[#D97745] transition-colors block">
                    {cat.name}
                  </span>
                  <span className="text-[11px] text-stone-500">
                    {countLabel}
                  </span>
                </div>
              </div>

              <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-[#D97745] group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
