'use client';

import React from 'react';

export default function HeroBanner() {
  return (
    <div className="w-full max-w-full rounded-2xl bg-brand-charcoal px-3 py-2.5 text-center text-white shadow-xs flex items-center gap-2 max-md:min-h-16 md:max-h-[100px] md:gap-4 md:px-6 md:py-4">
      <div className="mx-auto w-full min-w-0 max-w-md flex-1 space-y-1 max-md:text-left">
        <h1 className="mobile-custom-heading text-lg font-black tracking-tight max-md:text-[15px] max-md:font-bold max-md:leading-5 md:text-2xl md:leading-tight">
          <span className="text-white">Find it. </span>
          <span className="text-[#D97745]">Buy it. </span>
          <span className="text-white">Sell it.</span>
        </h1>
        <p className="mobile-secondary text-xs text-stone-300 max-md:leading-4 md:text-sm">
          Buy, sell and book near you, across Kenya.
        </p>
      </div>
      <svg aria-hidden="true" className="h-11 w-[60px] shrink-0 md:h-16 md:w-[86px]" viewBox="0 0 64 48" fill="none">
        <g stroke="var(--color-burnt-orange)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M35 12h14l2 19H33l2-19Z" fill="var(--color-charcoal)" />
          <path d="M38 12V8a4 4 0 0 1 8 0v4" />
          <path d="M19 17h16l2 14H17l2-14Z" fill="var(--color-burnt-orange)" />
          <path d="M23 17v-3a4 4 0 0 1 8 0v3" />
          <path d="M5 11h5l8 25h32M14 24h44l-5 10H17l-3-10Z" fill="var(--color-charcoal)" />
          <path d="M24 27v4m8-4v4m8-4v4m8-4v4" />
          <circle cx="22" cy="41" r="3" fill="var(--color-burnt-orange)" />
          <circle cx="47" cy="41" r="3" fill="var(--color-burnt-orange)" />
        </g>
      </svg>
    </div>
  );
}
