'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

export default function HeroBanner() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/search');
    }
  };

  return (
    <div className="bg-[#242B32] text-white rounded-2xl py-4 px-4 sm:py-6 sm:px-6 my-2 sm:my-3 shadow-xs">
      <div className="text-center max-w-lg mx-auto">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
          Find it. <span className="text-[#D97745]">Buy it.</span> Sell it.
        </h1>
        <p className="text-xs sm:text-sm text-stone-300 mt-1">
          Buy, sell and book near you, across Kenya.
        </p>

        {/* Integrated Search Bar (Prominently accessible on mobile and tablet) */}
        <form
          onSubmit={handleSearch}
          className="mt-3.5 flex items-center bg-white rounded-xl overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-[#D97745] border border-stone-200"
        >
          <Search className="w-4 h-4 text-stone-400 ml-3 shrink-0" />
          <input
            type="text"
            placeholder="Search phones, laptops, services, town..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full py-2.5 px-2.5 text-xs text-[#242B32] placeholder-stone-400 focus:outline-none"
          />
          <button
            type="submit"
            className="bg-[#D97745] hover:bg-[#C26332] text-white px-4 py-2.5 text-xs font-bold shrink-0 transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>
    </div>
  );
}
