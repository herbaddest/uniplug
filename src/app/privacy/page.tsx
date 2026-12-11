'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Lock } from 'lucide-react';

export default function PrivacyPage() {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== 'undefined' && document.referrer && !document.referrer.includes('/privacy')) {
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
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#242B32]">
            Privacy Policy
          </h1>
          <p className="text-xs text-stone-500">
            Compliance: Kenya Data Protection Act, 2019 • UniPlug Kenya
          </p>
        </div>
      </div>

      <div className="mobile-stack text-xs sm:text-sm text-stone-700 space-y-5 leading-relaxed bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-xs max-md:p-3">
        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">1. Overview</h2>
          <p>
            UniPlug respects your privacy and is dedicated to handling your personal data responsibly. This Privacy Policy explains what personal information we collect, how it is utilized, and your privacy rights under the <strong>Kenya Data Protection Act, 2019</strong>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">2. Information We Collect</h2>
          <p>We collect only the information necessary to provide a functional and safe marketplace experience:</p>
          <ul className="list-disc pl-5 space-y-1 text-stone-600 text-xs">
            <li><strong>Account Data:</strong> Full name, email address, phone number, and optional WhatsApp contact number provided during registration.</li>
            <li><strong>Listing Content:</strong> Titles, item descriptions, price, category, county, town/area, and photographs uploaded to Cloudflare R2 storage.</li>
            <li><strong>Communication Data:</strong> In-app chat messages exchanged between buyers and sellers to enable customer support and dispute resolution.</li>
            <li><strong>Technical Data:</strong> Browser type, approximate geographical county, and interaction timestamps used solely for platform stability and fraud prevention.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">3. Seller Contact Visibility Controls</h2>
          <p>
            We believe in giving users strict control over their contact details:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-stone-600 text-xs">
            <li>Your email address is <strong>never</strong> displayed publicly on listings or seller profile pages.</li>
            <li>Your phone number and WhatsApp button appear on listings <strong>only</strong> if you explicitly check the opt-in permission.</li>
            <li>You can disable contact visibility at any time in your <strong>Account Settings</strong>, after which buyers can communicate with you exclusively through UniPlug&rsquo;s internal chat.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">4. How We Use Your Information</h2>
          <ul className="list-disc pl-5 space-y-1 text-stone-600 text-xs">
            <li>To create and manage your secure account.</li>
            <li>To publish and display your product or service listings to nearby buyers.</li>
            <li>To facilitate direct 1-to-1 messaging between buyers and sellers.</li>
            <li>To notify you about enquiries, listing approvals, or safety alerts.</li>
            <li>To identify and prevent fraud, counterfeit sales, and abusive behavior.</li>
          </ul>
          <p className="font-semibold text-stone-800 text-xs">
            We never sell, rent, or trade your personal information to third-party data brokers or marketing agencies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">5. Data Security & Storage</h2>
          <p>
            Your account credentials are protected using industry-standard hashing (bcrypt/argon2 via Supabase Auth). Photos are stored on Cloudflare R2 object storage with encrypted transport (HTTPS/TLS).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-base text-[#242B32]">6. Your Rights Under the Kenya Data Protection Act</h2>
          <p>Under Kenyan law, you have the right to:</p>
          <ul className="list-disc pl-5 space-y-1 text-stone-600 text-xs">
            <li>Access the personal data we hold about you.</li>
            <li>Request correction of inaccurate or incomplete personal information.</li>
            <li>Request deletion of your account and associated listings.</li>
            <li>Object to or restrict the processing of your personal information.</li>
          </ul>
          <p>
            You can exercise these rights directly within your Account Settings or by emailing <a href="mailto:privacy@uniplug.ke" className="text-[#D97745] font-semibold hover:underline">privacy@uniplug.ke</a>.
          </p>
        </section>

        <section className="space-y-2 pt-2 border-t border-stone-100">
          <h2 className="font-bold text-base text-[#242B32]">7. Updates to This Policy</h2>
          <p>
            We may periodically revise this Privacy Policy to reflect platform enhancements or legal requirements. Material changes will be accompanied by an update notification on the website.
          </p>
        </section>
      </div>
    </div>
  );
}
