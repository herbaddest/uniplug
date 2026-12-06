'use client';

import React from 'react';

export default function HeroBanner() {
  return (
    <div className="bg-[#242B32] text-white rounded-2xl py-4 px-5 sm:py-6 sm:px-6 text-center my-2 sm:my-3 shadow-xs">
      <div className="max-w-lg mx-auto space-y-1">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight">
          <span className="text-white">Find it. </span>
          <span className="text-[#D97745]">Buy it. </span>
          <span className="text-white">Sell it.</span>
        </h1>
        <p className="text-xs sm:text-sm text-stone-300">
          Buy, sell and book near you, across Kenya.
        </p>
      </div>
    </div>
  );
}
