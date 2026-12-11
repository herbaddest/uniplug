import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  MapPin,
  Eye,
  Banknote,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

export default function SafetyPage() {
  return (
    <div className="mobile-page mobile-stack w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8 min-w-0">
      {/* Back button */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      {/* Header */}
      <div className="space-y-2 pb-4 border-b border-stone-200">
        <h1 className="text-xl sm:text-2xl font-black text-[#242B32] tracking-tight">
          Safety Guidelines & Smart Trading
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
          UniPlug connects local sellers, students, and community members. Follow these simple rules to ensure safe, smooth, and transparent transactions near you.
        </p>
      </div>

      {/* 4 Golden Rules: Flat Layout with subtle dividers */}
      <div className="space-y-5 divide-y divide-stone-200/80">
        <div className="pt-4 first:pt-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#D97745] text-white flex items-center justify-center font-bold text-xs shrink-0">
              1
            </span>
            <h3 className="font-bold text-sm text-[#242B32]">
              Always Meet in Daylight Public Spots
            </h3>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed pl-8">
            Never arrange to meet in private rooms, deserted pathways, or isolated spots after dark. Pick busy, well-lit public hubs like university gates, shopping centers, or cafes.
          </p>
        </div>

        <div className="pt-4 space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#D97745] text-white flex items-center justify-center font-bold text-xs shrink-0">
              2
            </span>
            <h3 className="font-bold text-sm text-[#242B32]">
              Never Send Advance Deposits (Inspect Before You Pay)
            </h3>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed pl-8">
            Beware of anyone demanding "delivery fare" or "booking deposits" before you inspect the item. Legitimate sellers will gladly meet you in person.
          </p>
        </div>

        <div className="pt-4 space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#D97745] text-white flex items-center justify-center font-bold text-xs shrink-0">
              3
            </span>
            <h3 className="font-bold text-sm text-[#242B32]">
              Thoroughly Test and Inspect Items
            </h3>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed pl-8">
            Turn on electronics, test charger ports, verify laptop batteries and check textbooks for missing pages before handing over cash or sending M-Pesa.
          </p>
        </div>

        <div className="pt-4 space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#D97745] text-white flex items-center justify-center font-bold text-xs shrink-0">
              4
            </span>
            <h3 className="font-bold text-sm text-[#242B32]">
              Pay Direct Upon Handoff
            </h3>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed pl-8">
            Pay the seller directly via M-Pesa or cash only after you receive the item or service. Zero platform fees are deducted.
          </p>
        </div>
      </div>

      {/* Recommended Handoff Locations */}
      <div id="spots" className="pt-6 border-t border-stone-200 space-y-3">
        <h3 className="font-bold text-sm text-[#242B32] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#D97745]" />
          <span>Recommended Public Meeting Zones</span>
        </h3>
        <p className="text-xs text-stone-600">
          We recommend choosing recognized public landmarks when agreeing on a meetup:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
          {[
            'Main Campus: Student Union Building Plaza',
            'Main Campus: Jomo Kenyatta Library Entrance',
            'CBD: Kencom / National Archives Meeting Point',
            'Westlands: Sarit Centre / Westgate Public Area',
            'Chiromo: Science Complex Quadrangle',
            'Parklands: City Park / Public Hub',
          ].map((spot, i) => (
            <div key={i} className="flex items-center gap-2 p-2 bg-stone-50 rounded border border-stone-200 text-stone-700">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{spot}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Reporting */}
      <div id="reporting" className="pt-6 border-t border-stone-200 space-y-2 text-xs">
        <div className="flex items-center gap-1.5 text-red-600 font-bold">
          <AlertTriangle className="w-4 h-4" />
          <span>Reporting Suspicious Users or Prohibited Listings</span>
        </div>
        <p className="text-stone-600 leading-relaxed">
          If you encounter suspicious listings, counterfeit items, or aggressive behavior, click the <strong>Report</strong> link on any listing. Our moderation team reviews all reports promptly.
        </p>
      </div>
    </div>
  );
}
