'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();

  // Internal and workflow pages do NOT have a footer
  if (
    pathname.startsWith('/messages') ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/sell') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/notifications') ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/safety') ||
    pathname.startsWith('/sellers/') ||
    (pathname.startsWith('/listings/') && !pathname.endsWith('/edit')) ||
    pathname.includes('/edit')
  ) {
    return null;
  }

  // No footer on mobile. Desktop: one slim line with Safety, Terms, Privacy and copyright
  return (
    <footer className="hidden md:block bg-[#242B32] text-stone-300 py-3.5 border-t border-stone-800 text-xs mt-auto">
      <div className="w-full max-w-screen-sm md:max-w-3xl mx-auto px-4 flex items-center justify-between text-xs min-w-0">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-[#D97745] flex items-center justify-center text-white font-black text-[10px]">
            UP
          </div>
          <span className="font-bold text-white">UniPlug</span>
          <span className="text-stone-400 text-[11px]">— The Campus Plug</span>
        </div>

        <div className="flex items-center gap-5 text-stone-400 text-xs">
          <Link href="/safety" className="hover:text-white transition-colors">
            Safety
          </Link>
          <Link href="/terms" className="hover:text-white transition-colors">
            Terms
          </Link>
          <Link href="/privacy" className="hover:text-white transition-colors">
            Privacy
          </Link>
        </div>

        <p className="text-[11px] text-stone-400">
          © 2026 UniPlug. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
