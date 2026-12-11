'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function TermsPage() {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== 'undefined' && document.referrer && !document.referrer.includes('/terms')) {
      router.back();
    } else {
      router.push('/');
    }
  };

  return (
    <div className="mobile-page mobile-stack w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 min-w-0">
      {/* Header */}
      <div className="flex items-center gap-2.5 pb-3 border-b border-stone-200">
        <button
          type="button"
          onClick={handleBack}
          className="p-1.5 rounded-lg text-stone-600 hover:text-[#D97745] hover:bg-stone-100 transition-colors"
          title="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#242B32]">
            Terms of Service
          </h1>
          <p className="text-xs text-stone-500">Effective Date: December 2026 • UniPlug Kenya</p>
        </div>
      </div>

      <div className="mobile-stack text-xs sm:text-sm text-stone-700 space-y-5 leading-relaxed bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-xs max-md:p-3">
        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">1. Introduction & Agreement</h2>
          <p>
            Welcome to UniPlug (&ldquo;UniPlug&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;). By visiting our website, creating an account, posting a listing, or contacting a seller, you agree to comply with and be legally bound by these Terms of Service and our Privacy Policy.
          </p>
          <p>
            If you do not agree to these terms, please discontinue using the platform. You must be at least 18 years old or possess legal parental or guardian consent to use this service.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">2. Nature of the Platform</h2>
          <p>
            UniPlug operates exclusively as a neutral online venue and local noticeboard connecting independent buyers and sellers across Kenyan counties.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-stone-600 text-xs">
            <li>UniPlug does not own, manufacture, store, or inspect items listed by users.</li>
            <li>UniPlug is not an auctioneer, retailer, or financial intermediary.</li>
            <li>We do not hold funds, process card transactions, or act as an escrow agent.</li>
            <li>All contracts, agreements, warranties, and payments take place directly and independently between the buyer and seller.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">3. Meetups, Inspections & Payments</h2>
          <p>
            For your safety and protection, UniPlug strongly mandates that:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-stone-600 text-xs">
            <li><strong>Inspect before payment:</strong> Always examine and test physical goods or verify services thoroughly before transferring any payment.</li>
            <li><strong>No advance deposits:</strong> Never send advance booking fees, delivery fare, or M-Pesa deposits to an unverified individual before meeting in person.</li>
            <li><strong>Public meeting locations:</strong> Arrange exchanges during daytime hours in well-lit, busy public areas (such as shopping malls, university gates, coffee shops, or public transit hubs).</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">4. Seller Obligations & Prohibited Items</h2>
          <p>
            Sellers are strictly responsible for the accuracy, legality, and description of their listings. Pricing must be transparently quoted in Kenya Shillings (KSh).
          </p>
          <p className="font-semibold text-stone-800 text-xs">The following items and services are strictly prohibited on UniPlug:</p>
          <ul className="list-disc pl-5 space-y-1 text-stone-600 text-xs">
            <li>Stolen property or counterfeit, pirated, or replica merchandise.</li>
            <li>Firearms, ammunition, weapons, or explosives.</li>
            <li>Prescription medications, controlled substances, illegal drugs, or drug paraphernalia.</li>
            <li>Adult or sexually explicit content and services.</li>
            <li>Academic cheating, contract essay writing, or examination malpractice services.</li>
            <li>Hazardous chemicals, toxic substances, or wildlife products prohibited by Kenyan wildlife laws.</li>
          </ul>
          <p>
            Listings found violating these standards will be deleted immediately without notice, and associated accounts will be permanently suspended.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">5. Account Security & Contact Permissions</h2>
          <p>
            You are responsible for safeguarding your login credentials. You may not impersonate other individuals or organizations.
          </p>
          <p>
            Sellers have granular privacy controls: your phone number and WhatsApp contact link are displayed publicly on listings only if you deliberately opt in. You may toggle this permission off at any time in your Account Settings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">6. Disclaimer of Warranties & Limitation of Liability</h2>
          <p>
            UniPlug provides the platform on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind, whether express or implied.
          </p>
          <p>
            To the maximum extent permitted by the laws of Kenya, UniPlug, its directors, and affiliates shall not be liable for any direct, indirect, incidental, punitive, or consequential damages arising from transactions, item defects, personal interactions, financial loss, or meetup safety issues between users.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">7. Dispute Resolution & Governing Law</h2>
          <p>
            These Terms shall be governed by and construed in accordance with the Laws of the Republic of Kenya. Any disputes arising in connection with the platform shall be subject to the jurisdiction of the courts of Kenya.
          </p>
        </section>

        <section className="space-y-2 pt-2 border-t border-stone-100">
          <h2 className="font-bold text-base text-[#242B32]">8. Contact & Reporting</h2>
          <p>
            If you encounter fraudulent activity, prohibited items, or harassment on UniPlug, please use the in-app &ldquo;Report Listing&rdquo; button or contact our community moderation team at <a href="mailto:support@uniplug.ke" className="text-[#D97745] font-semibold hover:underline">support@uniplug.ke</a>.
          </p>
        </section>
      </div>
    </div>
  );
}
