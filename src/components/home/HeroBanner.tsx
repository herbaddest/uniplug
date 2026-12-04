'use client';

import React from 'react';

export default function HeroBanner() {
  return (
    <div className="bg-[#242B32] text-white rounded-2xl py-4 px-5 sm:py-5 sm:px-6 text-center my-2 sm:my-3">
      <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
        Find it. <span className="text-[#D97745]">Buy it.</span> Sell it.
      </h1>
      <p className="text-xs sm:text-sm text-stone-300 mt-1 max-w-md mx-auto">
        Buy, sell and book near you, across Kenya.
      </p>
    </div>
  );
}
