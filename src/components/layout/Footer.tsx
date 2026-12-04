'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();

  // Internal and workflow pages do NOT have a marketing footer
  if (
    pathname.startsWith('/messages') ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/sell') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/notifications') ||
    pathname.startsWith('/auth') ||
    pathname.includes('/edit')
  ) {
    return null;
  }

  // Small, clean public footer: only logo with "The Campus Plug", a few links, copyright, and bottom padding
  return (
    <footer className="bg-[#242B32] text-stone-300 py-6 border-t border-stone-800 text-xs mt-auto pb-28 sm:pb-8">
      <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#D97745] flex items-center justify-center text-white font-black text-xs">
            UP
          </div>
          <span className="font-bold text-white text-sm">UniPlug</span>
          <span className="text-stone-400 text-[11px]">— The Campus Plug</span>
        </div>

        <div className="flex items-center gap-5 text-stone-400 text-xs">
          <Link href="/categories" className="hover:text-white transition-colors">
            Categories
          </Link>
          <Link href="/safety" className="hover:text-white transition-colors">
            Safety Guidelines
          </Link>
        </div>

        <p className="text-[11px] text-stone-400">
          © 2026 UniPlug. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
