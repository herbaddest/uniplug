'use client';

import React from 'react';

export default function HeroBanner() {
  return (
    <div className="w-full max-w-full bg-[#242B32] text-white rounded-2xl py-5 px-4 sm:py-6 sm:px-6 text-center shadow-xs">
      <div className="w-full max-w-md mx-auto text-center space-y-1">
        <h1 className="text-xl sm:text-2xl font-black tracking-tight leading-tight text-center">
          <span className="text-white">Find it. </span>
          <span className="text-[#D97745]">Buy it. </span>
          <span className="text-white">Sell it.</span>
        </h1>
        <p className="text-xs sm:text-sm text-stone-300 text-center">
          Buy, sell and book near you, across Kenya.
        </p>
      </div>
    </div>
  );
}
