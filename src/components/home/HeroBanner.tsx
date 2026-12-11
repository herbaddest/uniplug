'use client';

import React from 'react';

export default function HeroBanner() {
  return (
    <div className="w-full max-w-full rounded-2xl bg-[#242B32] px-3 py-3 text-center text-white shadow-xs md:px-6 md:py-6">
      <div className="w-full max-w-md mx-auto text-center space-y-1">
        <h1 className="mobile-custom-heading text-center text-lg font-black tracking-tight max-md:text-[15px] max-md:font-bold max-md:leading-5 md:text-2xl md:leading-tight">
          <span className="text-white">Find it. </span>
          <span className="text-[#D97745]">Buy it. </span>
          <span className="text-white">Sell it.</span>
        </h1>
        <p className="mobile-secondary text-center text-xs text-stone-300 max-md:leading-4 md:text-sm">
          Buy, sell and book across Kenya
        </p>
      </div>
    </div>
  );
}
