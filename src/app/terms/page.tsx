'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function TermsPage() {
  const router = useRouter();

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
      {/* Header: Back arrow and short title */}
      <div className="flex items-center gap-2.5 pb-2.5 border-b border-stone-200">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors"
          title="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-base sm:text-lg font-bold text-[#242B32]">
          Terms of Service
        </h1>
        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded ml-auto">
          DRAFT
        </span>
      </div>

      <div className="text-xs text-stone-600 space-y-3 leading-relaxed">
        <p className="font-semibold text-stone-800">
          [DRAFT — FOR REVIEW PURPOSES ONLY]
        </p>
        <p>
          Welcome to UniPlug. By creating an account or using the platform, you agree to these Terms of Service.
        </p>
        <h2 className="font-bold text-stone-800 text-xs pt-1">1. Peer-to-Peer Transactions</h2>
        <p>
          UniPlug is a local community marketplace facilitating direct contact between buyers and sellers. All payments and item inspections take place in person. UniPlug does not hold funds, process online payments, or act as an escrow agent.
        </p>
        <h2 className="font-bold text-stone-800 text-xs pt-1">2. Listings & Prohibited Items</h2>
        <p>
          Sellers are responsible for the accuracy of their product and service listings. Illegal, counterfeit, hazardous, or stolen goods are strictly prohibited. Violating listings will be removed, and offending accounts suspended.
        </p>
        <h2 className="font-bold text-stone-800 text-xs pt-1">3. Safety & Conduct</h2>
        <p>
          Users must arrange meetups in daylight public locations. Users agree not to send advance deposits or transfer funds before inspecting items in person.
        </p>
        <h2 className="font-bold text-stone-800 text-xs pt-1">4. Limitation of Liability</h2>
        <p>
          UniPlug provides the platform &ldquo;as is&rdquo;. Users transact at their own risk and are advised to follow community safety guidelines.
        </p>
      </div>
    </div>
  );
}
