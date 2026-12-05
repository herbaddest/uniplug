'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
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
          Privacy Policy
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
          UniPlug respects your privacy and is committed to protecting your personal information. This Privacy Policy describes what information we collect and how it is handled.
        </p>
        <h2 className="font-bold text-stone-800 text-xs pt-1">1. Information We Collect</h2>
        <p>
          When you register an account, we collect your full name, phone number, email address, and optional location area. You may provide a separate WhatsApp number for buyer enquiries.
        </p>
        <h2 className="font-bold text-stone-800 text-xs pt-1">2. Contact Visibility Options</h2>
        <p>
          Your phone number and WhatsApp contact buttons are only displayed on listings if you explicitly opt-in to show them. You can toggle this permission on or off at any time in your Account Settings.
        </p>
        <h2 className="font-bold text-stone-800 text-xs pt-1">3. Internal Communications</h2>
        <p>
          Messages sent through UniPlug&rsquo;s internal chat are accessible only to the conversation participants and authorized moderators handling reported disputes.
        </p>
        <h2 className="font-bold text-stone-800 text-xs pt-1">4. Data Security</h2>
        <p>
          We do not sell, rent, or trade your personal information to third parties. Your account password is encrypted, and session credentials are kept secure.
        </p>
      </div>
    </div>
  );
}
