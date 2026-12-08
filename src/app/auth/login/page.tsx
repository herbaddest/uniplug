'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  LogIn,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Mail,
  RotateCcw,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  requestPasswordReset,
  resendSignupCode,
  signInWithPassword,
  verifyRecoveryCode,
  verifySignupCode,
} from '@/lib/auth/actions';

type Step = 'login' | 'confirm' | 'forgot' | 'forgot-code';

const inputClass =
  'w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]';
const primaryButtonClass =
  'w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs';
const codeInputClass =
  'w-full text-center text-xl font-bold tracking-widest p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl') || '/dashboard';
  const { refreshUser } = useAuth();

  const [step, setStep] = useState<Step>(searchParams.get('forgot') ? 'forgot' : 'login');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState(searchParams.get('error') || '');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  const go = (next: Step) => {
    setStep(next);
    setError('');
    setNotice('');
    setCode('');
  };

  const handleBack = () => {
    if (step !== 'login') {
      go('login');
      return;
    }
    if (typeof window !== 'undefined' && window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host) && !document.referrer.includes('/auth/')) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const finishSignedIn = async (destination = returnUrl) => {
    await refreshUser();
    router.replace(destination);
    router.refresh();
  };

  // LOGIN: signInWithPassword only. Correct password -> straight in, no code.
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    const { user, error: signInError, unconfirmed } = await signInWithPassword(email, password);

    if (signInError || !user) {
      setLoading(false);
      if (unconfirmed) {
        // Only an unconfirmed email ever sees a code screen.
        setStep('confirm');
        setCode('');
      }
      // Supabase's own message: "Invalid login credentials" / "Email not confirmed".
      setError(signInError?.message || 'Invalid login credentials');
      return;
    }

    await finishSignedIn();
    setLoading(false);
  };

  // CONFIRM (unconfirmed email): resend + verifyOtp type 'signup'
  const handleResendConfirmation = async () => {
    if (resendCooldown > 0 || !email.trim()) return;
    setError('');
    setNotice('');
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

  const handleConfirmCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const { user, error: verifyError } = await verifySignupCode(email, code);
    if (verifyError || !user) {
      setLoading(false);
      setError(verifyError?.message || 'Could not verify the code.');
      return;
    }
    await finishSignedIn();
    setLoading(false);
  };

  // FORGOT PASSWORD: resetPasswordForEmail -> code (or link) -> new password
  const handleForgotSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (resendCooldown > 0) return;
    setError('');
    setNotice('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    const { error: resetError, retryAfter } = await requestPasswordReset(email);
    setLoading(false);
    if (resetError) {
      setError(resetError.message);
      if (retryAfter) setResendCooldown(retryAfter);
      return;
    }
    setResendCooldown(60);
    if (step === 'forgot-code') {
      setNotice(`We sent a new code to ${email.trim()}.`);
    } else {
      go('forgot-code');
    }
  };

  const handleRecoveryCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const { user, error: verifyError } = await verifyRecoveryCode(email, code);
    if (verifyError || !user) {
      setLoading(false);
      setError(verifyError?.message || 'Could not verify the code.');
      return;
    }
    await finishSignedIn(`/auth/reset-password?returnUrl=${encodeURIComponent(returnUrl)}`);
    setLoading(false);
  };

  const titles: Record<Step, { title: string; subtitle: string }> = {
    login: {
      title: 'Sign in to UniPlug',
      subtitle: 'Enter your email and password to access your account.',
    },
    confirm: {
      title: 'Confirm your email',
      subtitle: 'Your account is not confirmed yet. Enter the code we emailed you.',
    },
    forgot: {
      title: 'Reset your password',
      subtitle: 'Enter your account email and we will send you a reset code.',
    },
    'forgot-code': {
      title: 'Check your email',
      subtitle: 'Enter the code we emailed you, or open the link in that email.',
    },
  };

  const codeField = (
    <div>
      <label className="block font-semibold text-stone-700 mb-1.5 text-center">Code from email</label>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        maxLength={10}
        autoFocus
        placeholder="123456"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        className={codeInputClass}
      />
    </div>
  );

  const emailBox = (
    <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-center space-y-1">
      <Mail className="w-5 h-5 text-[#D97745] mx-auto" />
      <p className="font-bold text-[#242B32] text-xs">{email.trim()}</p>
    </div>
  );

  const resendButton = (onClick: () => void) => (
    <div className="text-center pt-2">
      <button
        type="button"
        onClick={onClick}
        disabled={loading || resendCooldown > 0}
        className="text-xs text-[#D97745] font-semibold hover:underline inline-flex items-center gap-1 disabled:opacity-50"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>{resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}</span>
      </button>
    </div>
  );

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-white border border-stone-200/90 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        {/* Top bar */}
        <div className="flex items-center pb-3 border-b border-stone-100">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{step === 'login' ? 'Back to Marketplace' : 'Back to sign in'}</span>
          </button>
        </div>

        {/* Brand & Title */}
        <div className="text-center space-y-1.5 pt-1">
          <div className="w-10 h-10 rounded-xl bg-[#D97745] text-white font-black text-sm flex items-center justify-center mx-auto shadow-xs">
            UP
          </div>
          <h1 className="text-xl font-bold text-[#242B32] tracking-tight">{titles[step].title}</h1>
          <p className="text-xs text-stone-500">{titles[step].subtitle}</p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span className="font-semibold">{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {step === 'login' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1.5">Email address</label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-semibold text-stone-700">Password</label>
                <button
                  type="button"
                  onClick={() => go('forgot')}
                  className="text-[11px] text-[#D97745] font-semibold hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-10`}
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
            </div>

            <button type="submit" disabled={loading} className={primaryButtonClass}>
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>
        )}

        {step === 'confirm' && (
          <form onSubmit={handleConfirmCode} className="space-y-4 text-xs">
            {emailBox}
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={loading || resendCooldown > 0}
              className="w-full py-2 rounded-lg border border-[#D97745] text-[#D97745] font-bold hover:bg-[#FAF8F5] disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend code'}</span>
            </button>
            {codeField}
            <button type="submit" disabled={loading || code.length < 6} className={primaryButtonClass}>
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Confirming...' : 'Confirm email'}</span>
            </button>
          </form>
        )}

        {step === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1.5">Account email</label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <button type="submit" disabled={loading || resendCooldown > 0} className={primaryButtonClass}>
              <KeyRound className="w-4 h-4" />
              <span>
                {loading ? 'Sending...' : resendCooldown > 0 ? `Send code in ${resendCooldown}s` : 'Send reset code'}
              </span>
            </button>
          </form>
        )}

        {step === 'forgot-code' && (
          <form onSubmit={handleRecoveryCode} className="space-y-4 text-xs">
            {emailBox}
            {codeField}
            <button type="submit" disabled={loading || code.length < 6} className={primaryButtonClass}>
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Checking...' : 'Continue'}</span>
            </button>
            {resendButton(() => handleForgotSubmit())}
          </form>
        )}

        <p className="text-center text-xs text-stone-500 pt-2 border-t border-stone-100">
          Don't have an account yet?{' '}
          <Link
            href={`/auth/register${returnUrl ? `?returnUrl=${encodeURIComponent(returnUrl)}` : ''}`}
            className="font-bold text-[#D97745] hover:underline"
          >
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-sm mx-auto p-8 text-center text-xs text-stone-500">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
