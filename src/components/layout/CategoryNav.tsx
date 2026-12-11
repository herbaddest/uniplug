'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
};

export default function CategoryNav() {
  const pathname = usePathname();
  const { categories } = useCatalog();

  // Hide on Dashboard, Admin, Auth, and Homepage (where CategoryShowcase already exists)
  if (
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/auth') ||
    pathname === '/'
  ) {
    return null;
  }

  return (
    <div className="bg-[#FAF8F5] border-b border-[#E3DAC9]">
      <div className="max-w-7xl mx-auto px-4 py-2">
        {/* 8 Categories Scrolling Horizontal Bar */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar text-xs">
          <Link
            href="/categories"
            className="px-3 py-1.5 rounded-full bg-[#242B32] text-white font-bold text-xs shrink-0 hover:bg-[#38424D] transition-colors"
          >
            All Categories
          </Link>
          {categories.map((cat) => {
            const Icon = iconMap[cat.icon] || Package;
            const isActive = pathname.includes(cat.slug);

            return (
              <Link
                key={cat.id}
                href={`/search?category=${cat.slug}`}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all whitespace-nowrap shrink-0 text-xs ${
                  isActive
                    ? 'bg-[#D97745] text-white border-[#D97745] font-bold'
                    : 'bg-white hover:bg-[#F6F1E8] border-stone-200 text-[#242B32] hover:text-[#D97745] hover:border-[#D97745]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[#D97745]'}`} />
                <span>{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
