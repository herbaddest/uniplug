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
      campus_location: 'Nairobi',
    });
    setLoading(false);

    if (success) {
      sessionStorage.removeItem('uniplug_register_draft');
      router.push(returnUrl);
    } else {
      setError('Registration failed. Please check your details.');
    }
  };

  return (
    <div className="max-w-sm mx-auto px-4 py-6 space-y-5">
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
          Create account
        </h1>
        <Link
          href={`/auth/login${returnUrl ? `?returnUrl=${encodeURIComponent(returnUrl)}` : ''}`}
          className="ml-auto text-xs text-[#D97745] font-semibold hover:underline"
        >
          Sign in
        </Link>
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-50 text-xs text-red-600">
          {error}
        </div>
      )}

      {/* Flat Form (No outer box) */}
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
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
          className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{loading ? 'Creating account...' : 'Create account'}</span>
        </button>
      </form>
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
