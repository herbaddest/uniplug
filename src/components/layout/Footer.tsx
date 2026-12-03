'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, MapPin, AlertCircle, HeartHandshake } from 'lucide-react';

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

  // Clean, compact, minimal public footer
  return (
    <footer className="bg-[#242B32] text-stone-300 py-8 border-t border-stone-800 text-xs">
      <div className="max-w-7xl mx-auto px-4 space-y-6">
        {/* Compact Trust Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-6 border-b border-stone-800 text-stone-200">
          <div className="flex items-center gap-2.5 bg-stone-900/40 p-2.5 rounded-lg border border-stone-800/80">
            <ShieldCheck className="w-4 h-4 text-[#D97745] shrink-0" />
            <span className="text-[11px]">Verified Community Sellers</span>
          </div>

          <div className="flex items-center gap-2.5 bg-stone-900/40 p-2.5 rounded-lg border border-stone-800/80">
            <MapPin className="w-4 h-4 text-[#E5B94B] shrink-0" />
            <span className="text-[11px]">Public Campus Meeting Spots</span>
          </div>

          <div className="flex items-center gap-2.5 bg-stone-900/40 p-2.5 rounded-lg border border-stone-800/80">
            <HeartHandshake className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-[11px]">Inspect First, Pay Direct (0% Fees)</span>
          </div>
        </div>

        {/* Brand & Essential Navigation Links */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#D97745] flex items-center justify-center text-white font-black text-xs">
              UP
            </div>
            <span className="font-bold text-white text-sm">UniPlug</span>
            <span className="text-stone-500 text-[11px]">— The Campus Plug Marketplace</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-stone-400 text-xs">
            <Link href="/categories" className="hover:text-white transition-colors">
              Categories
            </Link>
            <Link href="/safety" className="hover:text-white transition-colors">
              Safety Guidelines
            </Link>
            <Link href="/dashboard" className="hover:text-white transition-colors">
              My Account
            </Link>
            <Link href="/sell" className="text-[#D97745] hover:underline font-semibold">
              Sell an Item
            </Link>
          </div>
        </div>

        {/* Bottom Disclaimer */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-500 pt-2 border-t border-stone-800/60 gap-2">
          <p>© 2026 UniPlug. Local campus & community marketplace.</p>
          <div className="flex items-center gap-1.5 text-stone-400">
            <AlertCircle className="w-3.5 h-3.5 text-[#E5B94B]" />
            <span>All prices in KSh. Pay upon in-person inspection.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
