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
  Scissors,
  Sparkles,
  Camera,
  Wrench,
  GraduationCap,
  Paintbrush,
} from 'lucide-react';
import { useCatalog } from '@/context/catalog-context';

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

export default function CategoryShowcase() {
  const { categories } = useCatalog();
  return (
    <section className="w-full max-w-full min-w-0 md:py-2">
      <div className="flex items-center justify-between mb-2 max-md:mb-1.5">
        <h2 className="text-base font-semibold text-[#242B32]">
          Explore categories
        </h2>
        <Link
          href="/categories"
          className="text-xs font-semibold text-[#D97745] hover:underline"
        >
          All Categories →
        </Link>
      </div>

      {/* Single Horizontal Scroll Row (Names never cut off, bounded within container) */}
      <div className="no-scrollbar flex w-full min-w-0 max-w-full items-center gap-2 overflow-x-auto md:py-1">
        {categories.map((cat) => {
          const Icon = iconMap[cat.icon] || Package;
          return (
            <Link
              key={cat.id}
              href={`/search?category=${cat.slug}`}
              className="flex h-[30px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-stone-200 bg-white px-3 text-[12px] font-semibold text-[#242B32] shadow-2xs transition-colors hover:border-[#D97745] hover:text-[#D97745] max-md:gap-1.5 max-md:px-2.5 max-md:font-medium md:h-auto md:py-1.5 md:text-xs"
            >
              <Icon className="w-3.5 h-3.5 text-[#D97745] shrink-0" />
              <span className="whitespace-nowrap">{cat.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
