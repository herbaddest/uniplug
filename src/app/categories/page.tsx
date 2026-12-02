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
  ChevronRight,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/data/categories';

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

export default function CategoriesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8 pb-4 border-b border-[#E3DAC9] flex items-start gap-4">
        <Link
          href="/"
          className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors shrink-0 mt-1"
          title="Back to Home"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D97745] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Campus Marketplace Directory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#242B32] tracking-tight">
            Browse All 8 Categories
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-2xl">
            Everything from course textbooks and hostel bedding to laptops, audio gear, and campus thrift fashion.
          </p>
        </div>
      </div>

      {/* Categories Grid with Subcategories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {INITIAL_CATEGORIES.map((cat) => {
          const Icon = iconMap[cat.icon] || Package;
          const subcats = INITIAL_SUBCATEGORIES.filter((s) => s.category_id === cat.id);

          return (
            <div
              key={cat.id}
              className="bg-white border border-[#E3DAC9] rounded-2xl p-5 hover:border-[#D97745] hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F6F1E8] text-[#D97745] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#242B32]">{cat.name}</h3>
                    <span className="text-[10px] text-stone-400 font-medium">
                      {cat.item_count || 12}+ listings
                    </span>
                  </div>
                </div>

                <p className="text-xs text-stone-500 mb-4 line-clamp-2">
                  {cat.description}
                </p>

                {/* Subcategories */}
                <div className="space-y-1.5 border-t border-stone-100 pt-3">
                  {subcats.map((sub) => (
                    <Link
                      key={sub.id}
                      href={`/search?category=${cat.slug}&subcategory=${sub.slug}`}
                      className="block text-xs text-stone-600 hover:text-[#D97745] hover:translate-x-1 transition-transform"
                    >
                      • {sub.name}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-stone-100">
                <Link
                  href={`/search?category=${cat.slug}`}
                  className="w-full text-xs font-bold text-[#D97745] hover:text-[#C26332] flex items-center justify-between group"
                >
                  <span>Explore All {cat.name}</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
