import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  MapPin,
  Eye,
  Banknote,
  AlertTriangle,
  Lock,
  PhoneCall,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

export default function SafetyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Back button */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-[#D97745] bg-white border border-stone-200 px-3 py-1.5 rounded-lg shadow-xs hover:border-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      {/* Header */}
      <div className="text-center space-y-3 pb-6 border-b border-[#E3DAC9]">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Trust & Safety Center</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[#242B32] tracking-tight">
          Campus Trading Guidelines & Safety Advice
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 max-w-xl mx-auto">
          UniPlug connects local sellers, students, and community members. Follow these simple rules to ensure safe, smooth, and transparent transactions on and around campus.
        </p>
      </div>

      {/* 4 Golden Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#E3DAC9] space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-[#D97745]/15 text-[#D97745] flex items-center justify-center font-black">
            1
          </div>
          <h3 className="font-bold text-base text-[#242B32]">
            Always Meet in Daytime Public Spots
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Never arrange to meet in private hostel rooms, deserted campus pathways, or outside campus after dark. Stick to high-traffic, well-lit campus hubs.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E3DAC9] space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-[#E5B94B]/20 text-[#242B32] flex items-center justify-center font-black">
            2
          </div>
          <h3 className="font-bold text-base text-[#242B32]">
            Never Send Advance M-Pesa Deposits
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Beware of anyone demanding "delivery fare" or "booking deposit" before you see the product. Legitimate student sellers will gladly meet you on campus.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E3DAC9] space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-black">
            3
          </div>
          <h3 className="font-bold text-base text-[#242B32]">
            Thoroughly Inspect Items First
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Turn on electronics, test charger ports, verify laptop batteries and check textbook editions for missing pages before handing over cash or sending M-Pesa.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E3DAC9] space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black">
            4
          </div>
          <h3 className="font-bold text-base text-[#242B32]">
            Confirm Identity & Stay on Campus
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Verify that your trading partner is an active university student. Keep communications recorded within Campus Market internal messages.
          </p>
        </div>
      </div>

      {/* Recommended Campus Meetup Spots */}
      <div id="spots" className="bg-[#FAF8F5] border border-[#E3DAC9] rounded-2xl p-6 sm:p-8 space-y-4">
        <h3 className="font-bold text-base text-[#242B32] flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#D97745]" />
          <span>Recommended Campus Handoff Locations (UoN & Nearby)</span>
        </h3>
        <p className="text-xs text-stone-600">
          We recommend choosing one of these designated student zones when agreeing on a meetup:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
          {[
            'Main Campus: Student Union Building (Ground Floor)',
            'Main Campus: Jomo Kenyatta Memorial Library (JKML) Steps',
            'Main Campus: Taifa Hall Covered Walkway',
            'Main Campus: UoN Towers Reception / Information Desk',
            'Chiromo Campus: Science Complex / Cafeteria Plaza',
            'Kenya Science Campus: Main Administration Quadrangle',
          ].map((spot, i) => (
            <div key={i} className="flex items-center gap-2 bg-white p-3 rounded-xl border border-stone-200 font-medium text-stone-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{spot}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Scam Prevention & Reporting */}
      <div id="reporting" className="bg-white border border-[#E3DAC9] rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
          <AlertTriangle className="w-5 h-5" />
          <span>Reporting Suspicious Users or Prohibited Listings</span>
        </div>
        <p className="text-xs text-stone-600 leading-relaxed">
          If you encounter counterfeit items, aggressive behavior, unverified sellers demanding prepayment, or stolen property, please click the <strong>Report</strong> flag on the listing or conversation. Campus moderators review all reports promptly and suspend violating student accounts.
        </p>
        <div className="pt-2">
          <Link
            href="/search"
            className="inline-block bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-5 py-2.5 rounded-lg transition-colors"
          >
            Return to Marketplace
          </Link>
        </div>
      </div>
    </div>
  );
}
