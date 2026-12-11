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
    <section className="w-full max-w-full min-w-0 py-2">
      <div className="flex items-center justify-between mb-2">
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
      <div className="w-full max-w-full min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {categories.map((cat) => {
          const Icon = iconMap[cat.icon] || Package;
          return (
            <Link
              key={cat.id}
              href={`/search?category=${cat.slug}`}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-stone-200 text-[#242B32] hover:border-[#D97745] hover:text-[#D97745] transition-all whitespace-nowrap shrink-0 text-xs font-semibold shadow-2xs"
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
