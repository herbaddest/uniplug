'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, UserPlus, CheckCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [campusLocation, setCampusLocation] = useState('Main Campus, Hostels');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const success = await register({
      full_name: fullName.trim(),
      email: email.trim(),
      phone_number: phoneNumber.trim(),
      campus_location: campusLocation.trim(),
    });
    setLoading(false);

    if (success) {
      router.push('/dashboard');
    } else {
      setError('Registration failed. Please check your details.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] bg-white border border-stone-200 px-3 py-1.5 rounded-lg shadow-xs hover:border-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      <div className="bg-white border border-[#E3DAC9] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#D97745] text-white flex items-center justify-center font-black text-xl mx-auto shadow-sm">
            UP
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#242B32]">
            Create Universal Account
          </h1>
          <p className="text-xs text-stone-500">
            One single account to browse, buy, save, and sell items.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Dennis Ochieng"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Student / University Email *
            </label>
            <input
              type="email"
              required
              placeholder="name@students.uonbi.ac.ke"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Phone Number (for M-Pesa & SMS) *
            </label>
            <input
              type="text"
              required
              placeholder="0712345678"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Campus / Hall Location
            </label>
            <input
              type="text"
              placeholder="e.g. Chiromo Campus or Hall 4 Hostels"
              value={campusLocation}
              onChange={(e) => setCampusLocation(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Create Password *
            </label>
            <input
              type="password"
              required
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div className="p-3 bg-[#FAF8F5] rounded-xl border border-stone-200 text-[11px] text-stone-600 flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              By registering, you get universal buyer and seller privileges. There are no separate dashboards.
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-3 rounded-lg text-xs sm:text-sm transition-colors flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? 'Creating Account...' : 'Register Universal Account'}</span>
          </button>
        </form>

        <div className="text-center text-xs text-stone-500">
          Already registered?{' '}
          <Link href="/auth/login" className="font-bold text-[#D97745] hover:underline">
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  );
}
