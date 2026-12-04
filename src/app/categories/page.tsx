'use client';

import React, { useState } from 'react';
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

  const filteredCategories = INITIAL_CATEGORIES.filter((cat) => {
    if (filterType === 'all') return true;
    return cat.type === filterType;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors shrink-0"
            title="Back to Home"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#242B32]">
              Marketplace Categories
            </h1>
            <p className="text-xs text-stone-500">
              Explore physical items and local services available across campus & community
            </p>
          </div>
        </div>

        {/* Type Filter Tabs: All, Products, Services */}
        <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1 rounded-lg transition-colors ${
              filterType === 'all'
                ? 'bg-white text-[#D97745] font-bold shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            All Categories
          </button>
          <button
            type="button"
            onClick={() => setFilterType('product')}
            className={`px-3 py-1 rounded-lg transition-colors ${
              filterType === 'product'
                ? 'bg-white text-[#D97745] font-bold shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Products
          </button>
          <button
            type="button"
            onClick={() => setFilterType('service')}
            className={`px-3 py-1 rounded-lg transition-colors ${
              filterType === 'service'
                ? 'bg-white text-[#D97745] font-bold shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Services & Skills
          </button>
        </div>
      </div>

      {/* Compact Categories Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {filteredCategories.map((cat) => {
          const Icon = iconMap[cat.icon] || Package;

          return (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="p-3 bg-white border border-[#E3DAC9] hover:border-[#D97745] rounded-xl flex items-center justify-between group transition-all shadow-2xs hover:shadow-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F6F1E8] group-hover:bg-[#D97745] text-[#D97745] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#242B32] group-hover:text-[#D97745] transition-colors block truncate leading-tight">
                    {cat.name}
                  </span>
                  <span className="text-[10px] text-stone-400">
                    {cat.item_count || 12}+ {cat.type === 'service' ? 'services' : 'listings'}
                  </span>
                </div>
              </div>

              <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-[#D97745] group-hover:translate-x-0.5 transition-all shrink-0 ml-1" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
