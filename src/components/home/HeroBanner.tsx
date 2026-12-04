'use client';

import React from 'react';

export default function HeroBanner() {
  return (
    <div className="py-2 sm:py-3 border-b border-stone-200/80">
      <h1 className="text-lg sm:text-2xl font-black text-[#242B32] tracking-tight">
        Buy, sell and book near you
      </h1>
      <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
        Community marketplace for goods and local services across Kenya.
      </p>
    </div>
  );
}
