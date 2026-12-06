'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/dashboard';
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [useSeparateWhatsApp, setUseSeparateWhatsApp] = useState(false);
  const [whatsAppNumber, setWhatsAppNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Restore draft if user opened terms/privacy or refreshed
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('uniplug_register_draft');
      if (saved) {
        const d = JSON.parse(saved);
        if (d.fullName) setFullName(d.fullName);
        if (d.phone) setPhone(d.phone);
        if (d.useSeparateWhatsApp) setUseSeparateWhatsApp(d.useSeparateWhatsApp);
        if (d.whatsAppNumber) setWhatsAppNumber(d.whatsAppNumber);
        if (d.email) setEmail(d.email);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Save draft on changes
  const saveDraft = (data: Record<string, any>) => {
    try {
      const current = {
        fullName,
        phone,
        useSeparateWhatsApp,
        whatsAppNumber,
        email,
        ...data,
      };
      sessionStorage.setItem('uniplug_register_draft', JSON.stringify(current));
    } catch (e) {
      console.error(e);
    }
  };

  const handleBack = () => {
    if (typeof window !== 'undefined' && document.referrer && !document.referrer.includes('/auth/')) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!agreedToTerms) {
      setError('You must agree to the Terms and Privacy Policy to continue.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const success = await register({
      full_name: fullName.trim(),
      email: email.trim(),
      password,
      phone_number: phone.trim(),
      whatsapp_number: useSeparateWhatsApp && whatsAppNumber.trim() ? whatsAppNumber.trim() : phone.trim(),
    });
    setLoading(false);

    if (success) {
      sessionStorage.removeItem('uniplug_register_draft');
      router.push(returnUrl);
    } else {
      setError('Registration failed. Please check your details and try again.');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-white border border-stone-200/90 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        {/* Header: Back arrow and link */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] transition-colors"
            title="Back to Marketplace"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Marketplace</span>
          </button>
          <Link
            href={`/auth/login${returnUrl ? `?returnUrl=${encodeURIComponent(returnUrl)}` : ''}`}
            className="text-xs text-[#D97745] font-semibold hover:underline"
          >
            Sign in
          </Link>
        </div>

        {/* Brand & Heading */}
        <div className="text-center space-y-1.5 pt-1">
          <div className="w-10 h-10 rounded-xl bg-[#D97745] text-white font-black text-sm flex items-center justify-center mx-auto shadow-xs">
            UP
          </div>
          <h1 className="text-xl font-bold text-[#242B32] tracking-tight">
            Create an account
          </h1>
          <p className="text-xs text-stone-500">
            Join UniPlug to buy, sell, message, and book services near you.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Full name *
          </label>
          <input
            type="text"
            required
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              saveDraft({ fullName: e.target.value });
            }}
            className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Phone (WhatsApp) *
          </label>
          <input
            type="tel"
            required
            placeholder="e.g. 0712 345 678"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              saveDraft({ phone: e.target.value });
            }}
            className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        {/* Toggle to reveal separate WhatsApp field */}
        <div className="pt-0.5">
          <label className="flex items-center gap-2 cursor-pointer text-stone-600 select-none">
            <input
              type="checkbox"
              checked={useSeparateWhatsApp}
              onChange={(e) => {
                setUseSeparateWhatsApp(e.target.checked);
                saveDraft({ useSeparateWhatsApp: e.target.checked });
              }}
              className="rounded text-[#D97745]"
            />
            <span>Use a different number for WhatsApp</span>
          </label>

          {useSeparateWhatsApp && (
            <div className="mt-2 pl-5">
              <label className="block font-semibold text-stone-700 mb-1">
                WhatsApp number *
              </label>
              <input
                type="tel"
                required={useSeparateWhatsApp}
                placeholder="e.g. 0722 000 000"
                value={whatsAppNumber}
                onChange={(e) => {
                  setWhatsAppNumber(e.target.value);
                  saveDraft({ whatsAppNumber: e.target.value });
                }}
                className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Email address *
          </label>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              saveDraft({ email: e.target.value });
            }}
            className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        <div>
          <label className="block font-semibold text-stone-700 mb-1">
            Password *
          </label>
          <input
            type="password"
            required
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
          />
        </div>

        {/* Unticked required checkbox: I agree to Terms and Privacy */}
        <div className="pt-1">
          <label className="flex items-start gap-2 cursor-pointer text-stone-700 select-none leading-relaxed">
            <input
              type="checkbox"
              required
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="rounded text-[#D97745] mt-0.5"
            />
            <span>
              I agree to the{' '}
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D97745] font-semibold hover:underline"
              >
                Terms
              </Link>{' '}
              and{' '}
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D97745] font-semibold hover:underline"
              >
                Privacy Policy
              </Link>
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{loading ? 'Creating account...' : 'Create account'}</span>
        </button>
      </form>

      <p className="text-center text-xs text-stone-500 pt-2 border-t border-stone-100">
        Already have an account?{' '}
        <Link
          href={`/auth/login${returnUrl ? `?returnUrl=${encodeURIComponent(returnUrl)}` : ''}`}
          className="font-bold text-[#D97745] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="max-w-sm mx-auto p-8 text-center text-xs text-stone-500">Loading...</div>}>
      <RegisterContent />
    </Suspense>
  );
}
