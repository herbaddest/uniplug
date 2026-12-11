'use client';

import React from 'react';

export default function HeroBanner() {
  return (
    <div className="w-full max-w-full rounded-2xl bg-[#242B32] px-3 py-4 text-center text-white shadow-xs md:px-6 md:py-6">
      <div className="w-full max-w-md mx-auto text-center space-y-1">
        <h1 className="text-center text-lg font-black tracking-tight md:text-2xl md:leading-tight">
          <span className="text-white">Find it. </span>
          <span className="text-[#D97745]">Buy it. </span>
          <span className="text-white">Sell it.</span>
        </h1>
        <p className="text-center text-xs text-stone-300 md:text-sm">
          Buy, sell and book around DeKUT
        </p>
      </div>
    </div>
  );
}
