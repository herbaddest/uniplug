'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, MapPin, AlertCircle, HeartHandshake } from 'lucide-react';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';

export default function Footer() {
  const pathname = usePathname();

  // Minimal footer for Dashboard and Admin to maintain dedicated, uncluttered workspace
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin')) {
    return (
      <footer className="bg-white border-t border-[#E3DAC9] py-3.5 px-4 text-xs text-stone-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium text-stone-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
            <span>UniPlug — The Verified Campus Plug</span>
          </div>
          <p className="text-[11px] text-stone-400">
            Direct peer student transactions • Safe campus meetup points • No platform fees
          </p>
        </div>
      </footer>
    );
  }

  // Full Public Marketplace Footer
  return (
    <footer className="bg-[#242B32] text-stone-300 pt-10 pb-16 sm:pb-8 border-t border-stone-800 text-sm">
      <div className="max-w-7xl mx-auto px-4">
        {/* Safety & Trust Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pb-8 border-b border-stone-800 text-stone-200">
          <div className="flex items-start gap-3 bg-stone-900/40 p-3.5 rounded-xl border border-stone-800">
            <div className="p-2 rounded-lg bg-[#D97745]/20 text-[#D97745] shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">Verified Seller Marketplace</h4>
              <p className="text-[11px] text-stone-400 mt-0.5 leading-relaxed">
                Trade with verified local and campus sellers. Safe, rated community.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 bg-stone-900/40 p-3.5 rounded-xl border border-stone-800">
            <div className="p-2 rounded-lg bg-[#E5B94B]/20 text-[#E5B94B] shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">Public Campus Meetups</h4>
              <p className="text-[11px] text-stone-400 mt-0.5 leading-relaxed">
                Meet at recognized spots like Student Union or Library gates for handoffs.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 bg-stone-900/40 p-3.5 rounded-xl border border-stone-800">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-white text-xs">Direct Peer Payment</h4>
              <p className="text-[11px] text-stone-400 mt-0.5 leading-relaxed">
                Inspect items in person, then pay directly via M-Pesa or cash. Zero platform fees.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Columns Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-[#D97745] flex items-center justify-center text-white font-black text-xs">
                UP
              </div>
              <span className="text-base font-bold text-white">UniPlug</span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed mb-3">
              The premier campus marketplace. Connecting verified sellers and buyers across campus.
            </p>
            <div className="text-[11px] text-stone-400">
              <span className="text-[#E5B94B] font-semibold">Campus:</span> Main Campus, Chiromo & Hostels
            </div>
          </div>

          <div>
            <h5 className="text-white font-bold text-xs uppercase tracking-wider mb-2.5">
              Categories
            </h5>
            <ul className="space-y-1.5 text-xs text-stone-400">
              {INITIAL_CATEGORIES.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/search?category=${cat.slug}`}
                    className="hover:text-[#D97745] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h5 className="text-white font-bold text-xs uppercase tracking-wider mb-2.5">
              Safety & Trust
            </h5>
            <ul className="space-y-1.5 text-xs text-stone-400">
              <li>
                <Link href="/safety" className="hover:text-[#D97745] transition-colors">
                  Safe Trading Guidelines
                </Link>
              </li>
              <li>
                <Link href="/safety#spots" className="hover:text-[#D97745] transition-colors">
                  Recommended Meetup Spots
                </Link>
              </li>
              <li>
                <Link href="/safety#reporting" className="hover:text-[#D97745] transition-colors">
                  Report a Listing or User
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-white font-bold text-xs uppercase tracking-wider mb-2.5">
              Quick Links
            </h5>
            <ul className="space-y-1.5 text-xs text-stone-400">
              <li>
                <Link href="/sell" className="hover:text-[#D97745] transition-colors">
                  Post an Item Free
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-[#D97745] transition-colors">
                  Browse All Listings
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-[#D97745] transition-colors">
                  My Saved Items
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#D97745] transition-colors">
                  Account Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Disclaimer */}
        <div className="border-t border-stone-800 pt-5 flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-400 gap-2">
          <p>© 2026 Campus Market. Student peer-to-peer marketplace.</p>
          <div className="flex items-center gap-1.5 text-stone-400">
            <AlertCircle className="w-3.5 h-3.5 text-[#E5B94B]" />
            <span>All prices in KSh. Pay upon in-person campus inspection.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
