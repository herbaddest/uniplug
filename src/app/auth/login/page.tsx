'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  LogIn,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { getSafeReturnUrl } from '@/lib/auth/return-url';
import { requestPasswordReset, verifyRecoveryCode, verifySignupCode } from '@/lib/auth/actions';
import { createClient } from '@/lib/supabase/client';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = getSafeReturnUrl(searchParams.get('returnUrl'), '/dashboard');

  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [confirmCodeSent, setConfirmCodeSent] = useState(false);
  const [confirmCode, setConfirmCode] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot password modal state
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotCode, setForgotCode] = useState('');

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host) && !document.referrer.includes('/auth/')) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsUnconfirmed(false);
    setConfirmCodeSent(false);
    setResendMessage('');
    setLoading(true);

    const res = await login(email.trim(), password);
    setLoading(false);
    if (res.success) {
      router.push(returnUrl);
    } else {
      setError(res.error || 'Wrong email or password');
      if (res.isUnconfirmed) {
        setIsUnconfirmed(true);
      }
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) return;
    setResendMessage('');
    setLoading(true);
    const supabase = createClient();
    const { error: sendError } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
    setLoading(false);
    if (sendError) {
      setResendMessage(sendError.message);
      if (!sendError.message.startsWith('Please wait')) return;
    } else {
      setResendMessage('We emailed you a confirmation code. Enter it below.');
    }
    setConfirmCode('');
    setConfirmCodeSent(true);
  };

  const handleConfirmAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = confirmCode.replace(/\D/g, '');
    if (cleanCode.length < 6 || cleanCode.length > 10) {
      setResendMessage('Please enter the full code from your email.');
      return;
    }
    setLoading(true);
    const { error: verifyError } = await verifySignupCode(email, cleanCode);
    if (verifyError) {
      setLoading(false);
      setResendMessage('Invalid or expired code. Check the latest email or resend the code.');
      return;
    }
    const res = await login(email.trim(), password);
    setLoading(false);
    if (res.success) {
      router.push(returnUrl);
    } else {
      setIsUnconfirmed(false);
      setConfirmCodeSent(false);
      setError('Email confirmed. Please sign in.');
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    setForgotLoading(true);
    const { error: sendError } = await requestPasswordReset(forgotEmail);
    setForgotLoading(false);
    if (sendError) {
      setForgotError(sendError.message);
      return;
    }
    setForgotCode('');
    setForgotSuccess(true);
  };

  const handleVerifyResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    const cleanCode = forgotCode.replace(/\D/g, '');
    if (cleanCode.length < 6 || cleanCode.length > 10) {
      setForgotError('Please enter the full code from your email.');
      return;
    }

    setForgotLoading(true);
    const { error: verifyError } = await verifyRecoveryCode(forgotEmail, cleanCode);
    setForgotLoading(false);
    if (verifyError) {
      setForgotError('Invalid or expired code. Check the latest email or request a new code.');
      return;
    }
    router.push('/auth/reset-password');
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md bg-white border border-stone-200/90 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        {/* Top bar */}
        <div className="flex items-center pb-3 border-b border-stone-100">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] transition-colors"
            title="Back to Marketplace"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Marketplace</span>
          </button>
        </div>

        {/* Brand & Title */}
        <div className="text-center space-y-1.5 pt-1">
          <div className="w-10 h-10 rounded-xl bg-[#D97745] text-white font-black text-sm flex items-center justify-center mx-auto shadow-xs">
            UP
          </div>
          <h1 className="text-xl font-bold text-[#242B32] tracking-tight">
            Sign in to UniPlug
          </h1>
          <p className="text-xs text-stone-500">
            Enter your email and password to access your account.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 space-y-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span className="font-semibold">{error}</span>
            </div>
            {isUnconfirmed && (
              <div className="pt-1">
                {confirmCodeSent ? (
                  <form onSubmit={handleConfirmAccount} className="flex gap-2">
                    <input
                      type="text"
                      required
                      autoFocus
                      maxLength={10}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="Code"
                      value={confirmCode}
                      onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, ''))}
                      className="flex-1 min-w-0 px-2 py-1 border border-stone-200 rounded bg-white text-stone-800 font-mono tracking-widest focus:outline-none focus:border-[#D97745]"
                    />
                    <button
                      type="submit"
                      disabled={loading || confirmCode.length < 6}
                      className="px-2.5 py-1 rounded bg-[#D97745] text-white font-bold text-[11px] hover:bg-[#C26332] disabled:opacity-50"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={handleResendConfirmation}
                      disabled={loading}
                      className="px-2.5 py-1 rounded border border-stone-200 bg-white text-stone-600 font-bold text-[11px] hover:bg-stone-50 disabled:opacity-50"
                    >
                      Resend
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={loading}
                    className="px-2.5 py-1 rounded bg-[#D97745] text-white font-bold text-[11px] hover:bg-[#C26332] transition-colors disabled:opacity-50"
                  >
                    Send confirmation code
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {resendMessage && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
            {resendMessage}
          </div>
        )}

        {/* Password Login Form */}
        <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1.5">
              Email address
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-stone-700">Password</label>
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(email);
                  setForgotSuccess(false);
                  setIsForgotModalOpen(true);
                }}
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
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>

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

      {/* FORGOT PASSWORD MODAL */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200">
            <div className="space-y-1">
              <h3 className="font-bold text-base text-[#242B32]">Reset Password</h3>
              <p className="text-xs text-stone-500">
                {forgotSuccess
                  ? 'Enter the code we emailed you to choose a new password.'
                  : 'Enter your email and we will send you a reset code.'}
              </p>
            </div>

            {forgotError && (
              <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">{forgotError}</p>
            )}

            {forgotSuccess ? (
              <form onSubmit={handleVerifyResetCode} className="space-y-3 text-xs">
                <div className="flex items-start gap-2 text-stone-600 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    If an account exists for <strong>{forgotEmail.trim()}</strong>, we sent a reset code. Check your inbox and spam folder.
                  </span>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Reset Code</label>
                  <input
                    type="text"
                    required
                    autoFocus
                    maxLength={10}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="123456"
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, ''))}
                    className="w-full text-center text-lg font-mono font-bold tracking-widest p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotSuccess(false);
                      setForgotError('');
                    }}
                    className="flex-1 py-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading || forgotCode.length < 6}
                    className="flex-1 py-2 rounded-lg bg-[#D97745] hover:bg-[#C26332] text-white font-bold disabled:opacity-50"
                  >
                    {forgotLoading ? 'Checking...' : 'Verify code'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Account Email</label>
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="flex-1 py-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="flex-1 py-2 rounded-lg bg-[#D97745] hover:bg-[#C26332] text-white font-bold disabled:opacity-50"
                  >
                    {forgotLoading ? 'Sending...' : 'Send code'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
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
