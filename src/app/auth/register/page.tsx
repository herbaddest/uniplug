'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  UserPlus,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Mail,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { KENYAN_COUNTIES } from '@/lib/data/counties';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/dashboard';
  const { register } = useAuth();

  // Step 1: Form details, Step 2: Verify email code
  const [step, setStep] = useState<'form' | 'verify'>('form');

  // Form fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [useSeparateWhatsApp, setUseSeparateWhatsApp] = useState(false);
  const [whatsAppNumber, setWhatsAppNumber] = useState('');
  const [county, setCounty] = useState('Nairobi');
  const [area, setArea] = useState('Westlands');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Verification code fields
  const [enteredCode, setEnteredCode] = useState('');
  const [verificationToken, setVerificationToken] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Status state
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Cooldown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Restore draft
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('uniplug_register_draft');
      if (saved) {
        const d = JSON.parse(saved);
        if (d.fullName) setFullName(d.fullName);
        if (d.phone) setPhone(d.phone);
        if (d.useSeparateWhatsApp) setUseSeparateWhatsApp(d.useSeparateWhatsApp);
        if (d.whatsAppNumber) setWhatsAppNumber(d.whatsAppNumber);
        if (d.county) setCounty(d.county);
        if (d.area) setArea(d.area);
        if (d.email) setEmail(d.email);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const saveDraft = (data: Record<string, any>) => {
    try {
      const current = {
        fullName,
        phone,
        useSeparateWhatsApp,
        whatsAppNumber,
        county,
        area,
        email,
        ...data,
      };
      sessionStorage.setItem('uniplug_register_draft', JSON.stringify(current));
    } catch (e) {
      console.error(e);
    }
  };

  const handleBack = () => {
    if (step === 'verify') {
      setStep('form');
      setError('');
      return;
    }
    if (typeof window !== 'undefined' && document.referrer && !document.referrer.includes('/auth/')) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const isPasswordValid = password.length >= 6;

  // Step 1: Send verification code to email via Resend
  const handleRequestVerificationCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError('Please enter your real full name.');
      return;
    }

    if (!phone.trim() || phone.trim().length < 9) {
      setError('Please enter a valid phone number (e.g. 0712 345 678).');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!isPasswordValid) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (!agreedToTerms) {
      setError('You must accept the Terms of Service and Privacy Policy.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          fullName: fullName.trim(),
        }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to send verification code. Please check your email.');
        return;
      }

      setVerificationToken(data.verificationToken);
      setResendCooldown(60);
      setStep('verify');
    } catch (err: any) {
      setLoading(false);
      setError('Network error. Please check your connection and try again.');
    }
  };

  // Step 2: Resend code
  const handleResendCode = async () => {
    if (resendCooldown > 0) return;
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          fullName: fullName.trim(),
        }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to resend code.');
        return;
      }

      setVerificationToken(data.verificationToken);
      setResendCooldown(60);
    } catch {
      setLoading(false);
      setError('Network error. Please try again.');
    }
  };

  // Step 3: Verify code & complete Supabase registration
  const handleVerifyAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!enteredCode.trim() || enteredCode.trim().length < 6) {
      setError('Please enter the 6-digit code sent to your email.');
      return;
    }

    setLoading(true);

    // 1. Verify code
    try {
      const verifyRes = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: enteredCode.trim(),
          verificationToken,
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.verified) {
        setLoading(false);
        setError(verifyData.error || 'Incorrect code. Please double-check your email.');
        return;
      }
    } catch {
      setLoading(false);
      setError('Failed to verify code. Please try again.');
      return;
    }

    // 2. Code is verified! Create account in Supabase
    const success = await register({
      full_name: fullName.trim(),
      email: email.trim(),
      password,
      phone_number: phone.trim(),
      whatsapp_number: useSeparateWhatsApp && whatsAppNumber.trim() ? whatsAppNumber.trim() : phone.trim(),
      county,
      area: area.trim(),
    });

    setLoading(false);

    if (success) {
      sessionStorage.removeItem('uniplug_register_draft');
      router.push(returnUrl);
    } else {
      setError('Could not finish creating account. If this email is already registered, please sign in.');
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-white border border-stone-200/90 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        {/* Top bar */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{step === 'verify' ? 'Change Details' : 'Back to Marketplace'}</span>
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
            {step === 'verify' ? 'Check your email' : 'Create an account'}
          </h1>
          <p className="text-xs text-stone-500">
            {step === 'verify'
              ? `We sent a 6-digit confirmation code to ${email.trim()}`
              : 'Join UniPlug to buy, sell, message, and book services near you.'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* STEP 1: REGISTRATION FORM */}
        {step === 'form' && (
          <form onSubmit={handleRequestVerificationCode} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Full name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Grace Wanjiku"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  saveDraft({ fullName: e.target.value });
                }}
                className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Phone Number (WhatsApp) *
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
                className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
              />
            </div>

            {/* Separate WhatsApp checkbox */}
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
                <span className="text-[11px]">Use a different number for WhatsApp</span>
              </label>

              {useSeparateWhatsApp && (
                <div className="mt-2 pl-4">
                  <label className="block font-semibold text-stone-700 mb-1">
                    WhatsApp Number *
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

            {/* Location (County & Area) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  County *
                </label>
                <select
                  value={county}
                  onChange={(e) => {
                    setCounty(e.target.value);
                    saveDraft({ county: e.target.value });
                  }}
                  className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
                >
                  {KENYAN_COUNTIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Area / Town *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Westlands, CBD, Roysambu"
                  value={area}
                  onChange={(e) => {
                    setArea(e.target.value);
                    saveDraft({ area: e.target.value });
                  }}
                  className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Email address *
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  saveDraft({ email: e.target.value });
                }}
                className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs p-2.5 pr-10 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Friendly password rule helper */}
              <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
                <div
                  className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-white ${
                    isPasswordValid ? 'bg-emerald-600' : 'bg-stone-300'
                  }`}
                >
                  <Check className="w-2.5 h-2.5 stroke-3" />
                </div>
                <span className={isPasswordValid ? 'text-emerald-700 font-medium' : 'text-stone-500'}>
                  At least 6 characters (letters or numbers)
                </span>
              </div>
            </div>

            {/* Terms Checkbox */}
            <div className="pt-1">
              <label className="flex items-start gap-2 cursor-pointer text-stone-700 select-none leading-relaxed">
                <input
                  type="checkbox"
                  required
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="rounded text-[#D97745] mt-0.5 cursor-pointer"
                />
                <span className="text-[11px]">
                  I agree to the{' '}
                  <Link
                    href="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#D97745] font-semibold hover:underline"
                  >
                    Terms of Service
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
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Sending code...' : 'Continue →'}</span>
            </button>
          </form>
        )}

        {/* STEP 2: VERIFICATION CODE ENTRY */}
        {step === 'verify' && (
          <form onSubmit={handleVerifyAndRegister} className="space-y-4 text-xs">
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-center space-y-1">
              <Mail className="w-5 h-5 text-[#D97745] mx-auto" />
              <p className="text-stone-700 text-xs">
                Enter the 6-digit verification code sent to:
              </p>
              <p className="font-bold text-[#242B32] text-xs">{email.trim()}</p>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1.5 text-center">
                6-Digit Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                autoFocus
                placeholder="123456"
                value={enteredCode}
                onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, ''))}
                className="w-full text-center text-xl font-bold tracking-widest p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || enteredCode.length < 6}
              className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Creating account...' : 'Confirm Code & Register'}</span>
            </button>

            {/* Resend button */}
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={handleResendCode}
                disabled={loading || resendCooldown > 0}
                className="text-xs text-[#D97745] font-semibold hover:underline inline-flex items-center gap-1 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {resendCooldown > 0
                    ? `Resend code in ${resendCooldown}s`
                    : 'Didn’t receive the code? Resend'}
                </span>
              </button>
            </div>
          </form>
        )}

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
