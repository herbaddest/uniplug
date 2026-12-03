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
    <section className="my-6">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#E3DAC9]">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#242B32] tracking-tight">
            Shop by Category
          </h2>
          <p className="text-[11px] text-stone-500">
            Browse campus essentials by faculty and hostel department
          </p>
        </div>
        <Link
          href="/categories"
          className="text-xs font-semibold text-[#D97745] hover:underline"
        >
          All Categories →
        </Link>
      </div>

      <div className="grid grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-2.5">
        {INITIAL_CATEGORIES.map((cat) => {
          const Icon = iconMap[cat.icon] || Package;
          return (
            <Link
              key={cat.id}
              href={`/search?category=${cat.slug}`}
              className="group flex flex-col items-center text-center p-2.5 sm:p-3 rounded-xl bg-white border border-[#E3DAC9] hover:border-[#D97745] hover:shadow-xs transition-all"
            >
              <div className="w-10 h-10 rounded-lg bg-[#F6F1E8] group-hover:bg-[#D97745] text-[#D97745] group-hover:text-white flex items-center justify-center transition-colors mb-1.5 shadow-2xs">
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-[#242B32] group-hover:text-[#D97745] transition-colors line-clamp-1">
                {cat.name}
              </span>
              <span className="text-[10px] text-stone-400 mt-0.5">
                {cat.item_count || 12}+ items
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
