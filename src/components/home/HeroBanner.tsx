'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  BookOpen,
  Laptop,
  Home,
  Shirt,
} from 'lucide-react';

export default function HeroBanner() {
  const quickCategories = [
    { name: 'Laptops & Tech', slug: 'laptops-technology', icon: Laptop, count: '24+ items' },
    { name: 'Course Books', slug: 'books-stationery', icon: BookOpen, count: '50+ items' },
    { name: 'Room & Hostels', slug: 'room-essentials', icon: Home, count: '30+ items' },
    { name: 'Campus Wear', slug: 'clothes-shoes', icon: Shirt, count: '40+ items' },
  ];

  return (
    <div className="relative overflow-hidden bg-[#242B32] text-white rounded-2xl my-3 sm:my-5 shadow-sm border border-stone-800">
      {/* Decorative Subtle Ambient Light */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-72 h-72 bg-[#D97745]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 -mb-16 w-56 h-56 bg-[#E5B94B]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-6xl mx-auto px-5 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Headline and CTAs (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-stone-800 border border-stone-700 text-[#E5B94B] text-[11px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E5B94B]" />
            <span>UniPlug — The Verified Campus Plug</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Find it. <span className="text-[#D97745]">Buy it.</span> Sell it.
          </h1>

          <p className="text-xs sm:text-sm text-stone-300 max-w-lg leading-relaxed">
            Your trusted campus plug for great deals and everyday essentials. Discover quality laptops, textbooks, phones, room furniture, and verified local sellers.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href="/search"
              className="bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-lg flex items-center gap-2 shadow-xs transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Explore Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/sell"
              className="bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-lg flex items-center gap-1.5 border border-stone-700 transition-colors"
            >
              <PlusCircle className="w-4 h-4 text-[#E5B94B]" />
              <span>Sell an Item Free</span>
            </Link>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-stone-800/80 text-xs">
            <div>
              <p className="text-lg sm:text-xl font-black text-[#E5B94B]">1,200+</p>
              <p className="text-stone-400 text-[10px]">Campus Items</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-black text-white">0%</p>
              <p className="text-stone-400 text-[10px]">Platform Fees</p>
            </div>
            <div>
              <p className="text-lg sm:text-xl font-black text-emerald-400">100%</p>
              <p className="text-stone-400 text-[10px]">Verified Sellers</p>
            </div>
          </div>
        </div>

        {/* Right Column: Quick Category Access (5 cols) */}
        <div className="lg:col-span-5 hidden lg:block">
          <div className="bg-stone-900/60 p-4 rounded-xl border border-stone-800 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-stone-800 text-xs">
              <span className="font-bold text-stone-300">Popular Campus Categories</span>
              <Link href="/categories" className="text-[#D97745] hover:underline text-[11px] font-semibold">
                All 8 Categories →
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {quickCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.slug}
                    href={`/search?category=${cat.slug}`}
                    className="p-3 rounded-lg bg-stone-800/60 hover:bg-stone-800 border border-stone-700/60 hover:border-[#D97745] transition-all flex flex-col justify-between group"
                  >
                    <Icon className="w-5 h-5 text-[#D97745] mb-2 group-hover:scale-110 transition-transform" />
                    <div>
                      <span className="text-xs font-bold text-white block group-hover:text-[#D97745] transition-colors line-clamp-1">
                        {cat.name}
                      </span>
                      <span className="text-[10px] text-stone-400">{cat.count}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
