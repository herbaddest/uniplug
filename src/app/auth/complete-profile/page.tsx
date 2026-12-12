'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { getSafeReturnUrl } from '@/lib/auth/return-url';
import { hasRequiredProfilePhone } from '@/lib/auth/profile-completion';

function CompleteProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = getSafeReturnUrl(searchParams.get('returnUrl'), '/');
  const { user, loading, updateProfile } = useAuth();

  const [phone, setPhone] = useState('');
  const [useSeparateWhatsApp, setUseSeparateWhatsApp] = useState(false);
  const [whatsAppNumber, setWhatsAppNumber] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/auth/login?returnUrl=${encodeURIComponent('/auth/complete-profile?returnUrl=' + encodeURIComponent(returnUrl))}`);
      return;
    }
    if (hasRequiredProfilePhone(user)) {
      router.replace(returnUrl);
    }
  }, [loading, returnUrl, router, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    const cleanPhone = phone.trim();
    if (cleanPhone.length < 9 || !/^\+?[\d ()-]{9,30}$/.test(cleanPhone)) {
      setError('Enter a valid phone number, for example 0712 345 678.');
      return;
    }

    const cleanWhatsApp = useSeparateWhatsApp ? whatsAppNumber.trim() : cleanPhone;
    if (useSeparateWhatsApp && (cleanWhatsApp.length < 9 || !/^\+?[\d ()-]{9,30}$/.test(cleanWhatsApp))) {
      setError('Enter a valid optional WhatsApp number, or uncheck the separate WhatsApp option.');
      return;
    }

    setSaving(true);
    const saved = await updateProfile({
      phone_number: cleanPhone,
      whatsapp_number: cleanWhatsApp,
    });
    setSaving(false);

    if (!saved) {
      setError('Could not save your profile. Check your connection and try again.');
      return;
    }

    router.replace(returnUrl);
  };

  if (loading || !user) {
    return <div className="mx-auto max-w-sm p-8 text-center text-xs text-stone-500">Loading your profile...</div>;
  }

  return (
    <div className="mobile-page min-h-[85vh] flex items-center justify-center px-4 py-8 sm:py-12 max-md:min-h-0">
      <div className="mobile-stack w-full max-w-md bg-white border border-stone-200/90 rounded-2xl shadow-sm p-6 sm:p-8 space-y-5 max-md:p-3">
        <div className="flex items-center pb-3 border-b border-stone-100 max-md:pb-2">
          <button
            type="button"
            onClick={() => router.push(returnUrl)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>

        <div className="text-center space-y-2">
          <img
            src="/brand/uniplug-mark.png"
            alt="UniPlug"
            width={40}
            height={40}
            className="mx-auto h-10 w-10 rounded-xl object-cover shadow-xs"
          />
          <h1 className="text-xl font-bold tracking-tight text-[#242B32]">Complete your profile</h1>
          <p className="text-xs leading-relaxed text-stone-500">
            Add your phone number before posting a listing or showing seller contact details. Your number stays private unless you enable contact sharing in settings.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-semibold leading-relaxed">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label htmlFor="profile-phone" className="mb-1 block font-semibold text-stone-700">
              Phone number *
            </label>
            <input
              id="profile-phone"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="e.g. 0712 345 678"
              className="w-full rounded-lg border border-stone-200 p-2.5 text-xs focus:border-[#D97745] focus:outline-none focus:ring-1 focus:ring-[#D97745]"
            />
          </div>

          <label className="flex cursor-pointer select-none items-center gap-2 text-stone-600">
            <input
              type="checkbox"
              checked={useSeparateWhatsApp}
              onChange={(event) => setUseSeparateWhatsApp(event.target.checked)}
              className="rounded text-[#D97745]"
            />
            <span className="text-[11px]">Use a different number for WhatsApp</span>
          </label>

          {useSeparateWhatsApp && (
            <div className="pl-4">
              <label htmlFor="profile-whatsapp" className="mb-1 block font-semibold text-stone-700">
                WhatsApp number (optional)
              </label>
              <input
                id="profile-whatsapp"
                type="tel"
                autoComplete="tel"
                value={whatsAppNumber}
                onChange={(event) => setWhatsAppNumber(event.target.value)}
                placeholder="e.g. 0722 000 000"
                className="w-full rounded-lg border border-stone-200 p-2 text-xs focus:border-[#D97745] focus:outline-none focus:ring-1 focus:ring-[#D97745]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D97745] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#C26332] disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving...' : 'Save and continue'}
          </button>
        </form>

        <div className="flex items-center gap-2 rounded-lg bg-stone-50 p-2.5 text-[11px] text-stone-500">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>You can add or update these details later in your dashboard.</span>
        </div>

        <p className="border-t border-stone-100 pt-3 text-center text-[11px] text-stone-500">
          Need help? <Link href="/safety" className="font-semibold text-[#D97745] hover:underline">Read our safety guidance</Link>.
        </p>
      </div>
    </div>
  );
}

export default function CompleteProfilePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-sm p-8 text-center text-xs text-stone-500">Loading...</div>}>
      <CompleteProfileContent />
    </Suspense>
  );
}
