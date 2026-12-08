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
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  ACCOUNT_EXISTS_MESSAGE,
  resendSignupCode,
  signUpWithPassword,
  verifySignupCode,
  type SignUpResult,
} from '@/lib/auth/actions';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/dashboard';
  const { refreshUser } = useAuth();

  // Step 1: Form details, Step 2: Enter the code Supabase emailed
  const [step, setStep] = useState<'form' | 'verify'>('form');

  // Form fields (Full name, Phone (WhatsApp), Email, Password, Terms checkbox only)
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [useSeparateWhatsApp, setUseSeparateWhatsApp] = useState(false);
  const [whatsAppNumber, setWhatsAppNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Verification code fields
  const [enteredCode, setEnteredCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Status state
  const [error, setError] = useState('');
  const [accountExists, setAccountExists] = useState(false);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  // Cooldown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Restore draft (never the password)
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

  const clearMessages = () => {
    setError('');
    setAccountExists(false);
    setNotice('');
  };

  const handleBack = () => {
    if (step === 'verify') {
      setStep('form');
      setEnteredCode('');
      clearMessages();
      return;
    }
    if (typeof window !== 'undefined' && window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host) && !document.referrer.includes('/auth/')) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const isPasswordValid = password.length >= 6;

  const finishSignedIn = async () => {
    await refreshUser();
    try {
      sessionStorage.removeItem('uniplug_register_draft');
    } catch {}
    router.replace(returnUrl);
    router.refresh();
  };

  // Step 1: supabase.auth.signUp
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError('Please enter your full name.');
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
    let result: SignUpResult;
    try {
      result = await signUpWithPassword({
        email,
        password,
        fullName,
        phone,
        whatsapp: useSeparateWhatsApp && whatsAppNumber.trim() ? whatsAppNumber : phone,
        returnUrl,
      });
    } catch {
      setLoading(false);
      setError('Network error. Please check your connection and try again.');
      return;
    }
    setLoading(false);

    switch (result.status) {
      case 'code_sent':
        setEnteredCode('');
        setResendCooldown(60);
        setStep('verify');
        return;
      case 'unconfirmed_resent':
        setEnteredCode('');
        setResendCooldown(result.retryAfter ?? 60);
        setNotice(
          result.retryAfter
            ? 'This email is registered but not confirmed yet. We emailed you a code less than a minute ago. Enter it below.'
            : 'This email is registered but not confirmed yet. We emailed you a new code.'
        );
        setStep('verify');
        return;
      case 'exists':
        setError(ACCOUNT_EXISTS_MESSAGE);
        setAccountExists(true);
        return;
      case 'signed_in':
        await finishSignedIn();
        return;
      case 'error':
        setError(result.message);
        return;
    }
  };

  // Resend the sign-up code with supabase.auth.resend
  const handleResendCode = async () => {
    if (resendCooldown > 0) return;
    clearMessages();
    setLoading(true);
    const { error: resendError, retryAfter } = await resendSignupCode(email, returnUrl);
    setLoading(false);

    if (resendError) {
      setError(resendError.message);
      if (retryAfter) setResendCooldown(retryAfter);
      return;
    }
    setResendCooldown(60);
    setNotice(`We sent a new code to ${email.trim()}.`);
  };

  // Step 2: supabase.auth.verifyOtp({ type: 'signup' })
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();

    if (enteredCode.trim().length < 6) {
      setError('Please enter the code from your email.');
      return;
    }

    setLoading(true);
    const { user, error: verifyError } = await verifySignupCode(email, enteredCode);
    if (verifyError || !user) {
      setLoading(false);
      setError(verifyError?.message || 'Could not verify the code. Please try again.');
      return;
    }
    await finishSignedIn();
    setLoading(false);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-white border border-stone-200/90 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        {/* Top bar (Only back button, no duplicate sign in link) */}
        <div className="flex items-center pb-3 border-b border-stone-100">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{step === 'verify' ? 'Change Details' : 'Back to Marketplace'}</span>
          </button>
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
              ? 'Enter the code we emailed you'
              : 'Join UniPlug to buy, sell, message, and book services near you.'}
          </p>
        </div>

        {/* Error / Status Messages */}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-semibold">{error}</span>
            </div>

            {/* Email is already registered and confirmed: no code is ever sent */}
            {accountExists && (
              <div className="flex items-center gap-2 pt-1 border-t border-red-100">
                <Link
                  href={`/auth/login?email=${encodeURIComponent(email.trim())}${returnUrl ? `&returnUrl=${encodeURIComponent(returnUrl)}` : ''}`}
                  className="px-2.5 py-1 rounded bg-[#D97745] text-white font-bold text-[11px] hover:bg-[#C26332] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href={`/auth/login?forgot=1&email=${encodeURIComponent(email.trim())}`}
                  className="px-2.5 py-1 rounded border border-stone-200 bg-white text-stone-700 font-semibold text-[11px] hover:bg-stone-50"
                >
                  Reset password
                </Link>
              </div>
            )}
          </div>
        )}

        {notice && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* STEP 1: REGISTRATION FORM */}
        {step === 'form' && (
          <form onSubmit={handleSignUp} className="space-y-4 text-xs">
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

              {/* Password rule helper */}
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
              <span>{loading ? 'Creating account...' : 'Continue →'}</span>
            </button>
          </form>
        )}

        {/* STEP 2: VERIFICATION CODE ENTRY */}
        {step === 'verify' && (
          <form onSubmit={handleVerify} className="space-y-4 text-xs">
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-center space-y-1">
              <Mail className="w-5 h-5 text-[#D97745] mx-auto" />
              <p className="text-stone-700 text-xs">
                Enter the code we emailed you at:
              </p>
              <p className="font-bold text-[#242B32] text-xs">{email.trim()}</p>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1.5 text-center">
                Confirmation code
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={10}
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
              <span>{loading ? 'Confirming...' : 'Confirm email'}</span>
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
