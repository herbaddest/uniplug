'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, MapPin, Eye, Banknote } from 'lucide-react';

export default function SafetyTipsBanner() {
  return (
    <div className="my-10 bg-[#FAF7F2] border border-[#E3DAC9] rounded-2xl p-5 sm:p-7">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-5 pb-4 border-b border-[#E3DAC9]">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#D97745]">
            Campus Safety First
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-[#242B32]">
            How to Buy and Sell Safely on Campus
          </h3>
        </div>
        <Link
          href="/safety"
          className="text-xs font-bold text-[#D97745] hover:underline whitespace-nowrap"
        >
          Read full campus safety guidelines →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border border-stone-200">
          <div className="w-8 h-8 rounded-lg bg-[#E5B94B]/20 text-[#242B32] flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 text-[#D97745]" />
          </div>
          <div>
            <h5 className="font-bold text-[#242B32] mb-0.5">Meet in Daylight in Public</h5>
            <p className="text-stone-500 leading-relaxed text-[11px]">
              Always pick recognized campus spots: Student Union, Taifa Hall, or the Library entrance.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border border-stone-200">
          <div className="w-8 h-8 rounded-lg bg-[#D97745]/20 text-[#D97745] flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <h5 className="font-bold text-[#242B32] mb-0.5">Inspect First</h5>
            <p className="text-stone-500 leading-relaxed text-[11px]">
              Test electronics, check laptop batteries, and examine textbook pages thoroughly in person.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border border-stone-200">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Banknote className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h5 className="font-bold text-[#242B32] mb-0.5">Pay Direct Upon Handoff</h5>
            <p className="text-stone-500 leading-relaxed text-[11px]">
              Never send advance deposits. Pay directly via M-Pesa or cash only after you receive the item.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
