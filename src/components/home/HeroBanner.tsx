'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ShieldCheck, MapPin, Banknote } from 'lucide-react';

export default function HeroBanner() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    } else {
      router.push('/search');
    }
  };

  return (
    <div className="relative overflow-hidden bg-[#242B32] text-white rounded-xl my-2 p-5 sm:p-7 border border-stone-800">
      {/* Decorative Subtle Ambient Glow */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-[#D97745]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 -mb-16 w-56 h-56 bg-[#E5B94B]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-xl mx-auto text-center space-y-3">
        <h1 className="text-xl sm:text-3xl font-black tracking-tight leading-tight">
          Find it. <span className="text-[#D97745]">Buy it.</span> Sell it.
        </h1>

        <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-md mx-auto">
          The verified community marketplace for products & services. Buy electronics and room gear, or book local hairstylists, photographers & tech repair.
        </p>

        {/* Primary Integrated Search Bar */}
        <form onSubmit={handleHeroSearch} className="pt-1 max-w-md mx-auto">
          <div className="flex items-center bg-white rounded-lg overflow-hidden border-2 border-[#D97745] p-0.5">
            <Search className="w-4 h-4 text-stone-400 ml-2.5 shrink-0" />
            <input
              type="text"
              placeholder="Search products or services (e.g. laptop, braids, camera)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full text-xs text-[#242B32] placeholder-stone-400 px-2.5 py-1.5 focus:outline-none"
            />
            <button
              type="submit"
              className="bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-3.5 py-1.5 rounded-md shrink-0 transition-colors"
            >
              Search
            </button>
          </div>
        </form>

        {/* 3 Inline Trust Pillars */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 pt-1 text-[11px] text-stone-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Verified Sellers</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#E5B94B]" />
            <span>Campus Meeting Spots</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Banknote className="w-3.5 h-3.5 text-[#D97745]" />
            <span>0% Platform Fees</span>
          </div>
        </div>
      </div>
    </div>
  );
}
