'use client';

import React from 'react';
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
};

export default function CategoryShowcase() {
  return (
    <section className="my-8">
      <div className="flex items-end justify-between mb-4 pb-2 border-b border-[#E3DAC9]">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#242B32] tracking-tight">
            Shop by Category
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Everything you need for campus life, academic excellence & hostel comfort
          </p>
        </div>
        <Link
          href="/categories"
          className="text-xs sm:text-sm font-semibold text-[#D97745] hover:underline"
        >
          View all 8 categories →
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3">
        {INITIAL_CATEGORIES.map((cat) => {
          const Icon = iconMap[cat.icon] || Package;
          return (
            <Link
              key={cat.id}
              href={`/search?category=${cat.slug}`}
              className="group flex flex-col items-center text-center p-3 sm:p-4 rounded-xl bg-white border border-[#E3DAC9] hover:border-[#D97745] hover:shadow-md transition-all duration-200"
            >
              <div className="w-12 h-12 rounded-xl bg-[#F6F1E8] group-hover:bg-[#D97745] text-[#D97745] group-hover:text-white flex items-center justify-center transition-colors mb-2 shadow-xs">
                <Icon className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-[#242B32] group-hover:text-[#D97745] transition-colors line-clamp-2">
                {cat.name}
              </span>
              <span className="text-[10px] text-stone-400 mt-1">
                {cat.item_count || 10}+ items
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
