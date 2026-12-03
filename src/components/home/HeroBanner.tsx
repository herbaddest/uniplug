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
    <div className="relative overflow-hidden bg-[#242B32] text-white rounded-2xl my-3 shadow-xs border border-stone-800 p-6 sm:p-10">
      {/* Decorative Subtle Ambient Glow */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-[#D97745]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 -mb-16 w-56 h-56 bg-[#E5B94B]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-2xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-800/80 border border-stone-700 text-[#E5B94B] text-[11px] font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-[#E5B94B]" />
          <span>UniPlug — The Campus Plug Marketplace</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
          Find it. <span className="text-[#D97745]">Buy it.</span> Sell it.
        </h1>

        <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-lg mx-auto">
          Your trusted campus marketplace for textbooks, laptops, phones, furniture, and room essentials. Meet on campus, inspect in person, and pay direct.
        </p>

        {/* Primary Integrated Search Bar */}
        <form onSubmit={handleHeroSearch} className="pt-2 max-w-lg mx-auto">
          <div className="flex items-center bg-white rounded-xl overflow-hidden shadow-md border-2 border-[#D97745] p-1">
            <Search className="w-4 h-4 text-stone-400 ml-2.5 shrink-0" />
            <input
              type="text"
              placeholder="What are you looking for today? (e.g. calculator, laptop, mattress)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full text-xs sm:text-sm text-[#242B32] placeholder-stone-400 px-3 py-1.5 focus:outline-none"
            />
            <button
              type="submit"
              className="bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-4 py-2 rounded-lg shrink-0 transition-colors"
            >
              Search
            </button>
          </div>
        </form>

        {/* 3 Inline Trust Pillars */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 pt-3 text-[11px] text-stone-400">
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
