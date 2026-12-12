'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Eye, EyeOff, Check, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { EMAIL_CODE_PATTERN, MIN_PASSWORD_LENGTH, RECOVERY_EMAIL_KEY, requestPasswordReset, setPasswordWithCode } from '@/lib/auth/actions';

function ResetPasswordContent() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [sentCode, setSentCode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [codeVerified, setCodeVerified] = useState(false);
  const submitLockRef = useRef(false);

  const isPasswordValid = newPassword.length >= MIN_PASSWORD_LENGTH;
  const doPasswordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  useEffect(() => {
    try { setEmail(sessionStorage.getItem(RECOVERY_EMAIL_KEY) ?? ''); } catch {}
  }, []);

  async function handleRequestCode() {
    setError('');
    setSentCode(false);
    setSendingCode(true);
    const result = await requestPasswordReset(email);
    setSendingCode(false);
    if (result.success) setSentCode(true);
    else setError(result.error);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    setError('');

    if (!isPasswordValid) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!EMAIL_CODE_PATTERN.test(code.trim())) {
      setError('Enter the full reset code from your email.');
      return;
    }

    submitLockRef.current = true;
    setLoading(true);
    try {
      const result = await setPasswordWithCode('recovery', email, code.trim(), newPassword, codeVerified);
      if (!result.success) {
        if (result.verified) setCodeVerified(true);
        setError(result.error || 'Could not update your password.');
      } else {
        try { sessionStorage.removeItem(RECOVERY_EMAIL_KEY); } catch {}
        setSuccess(true);
        setTimeout(() => {
          router.push('/dashboard');
        }, 2000);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      submitLockRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="mobile-page min-h-[85vh] flex items-center justify-center px-4 py-8 sm:py-12 max-md:min-h-0">
      <div className="mobile-stack w-full max-w-md bg-white border border-stone-200/90 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6 max-md:p-3">
        <div className="flex items-center pb-3 border-b border-stone-100 max-md:pb-2">
          <button
            type="button"
            onClick={() => router.push('/auth/login')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] transition-colors"
            title="Back to sign in"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to sign in</span>
          </button>
        </div>

        <div className="text-center space-y-1.5">
          <img
            src="/brand/uniplug-mark.png"
            alt="UniPlug"
            width={40}
            height={40}
            className="mx-auto h-10 w-10 rounded-xl object-cover shadow-xs max-md:h-8 max-md:w-8"
          />
          <h1 className="text-xl font-bold text-[#242B32] tracking-tight">
            Create new password
          </h1>
          <p className="mobile-secondary text-xs text-stone-500">
            Choose a new secure password for your UniPlug account.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success ? (
          <div className="space-y-3 text-center py-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h3 className="font-bold text-base text-[#242B32]">Password Updated!</h3>
            <p className="text-xs text-stone-600">
              Your password has been changed successfully. Redirecting you to your account...
            </p>
            <Link
              href="/dashboard"
              className="mobile-action inline-block mt-2 px-4 py-2 bg-[#D97745] text-white font-bold rounded-lg text-xs"
            >
              Go to Account
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mobile-stack space-y-4 text-xs">
            <label className="block font-semibold text-stone-700">
              Account email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => { setEmail(event.target.value); setSentCode(false); setCode(''); setCodeVerified(false); }}
                className="mt-1.5 w-full p-2.5 border border-stone-200 rounded-lg"
              />
            </label>
            <label className="block font-semibold text-stone-700">
              Email reset code
              <input
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                value={code}
                onChange={(event) => { setCode(event.target.value.replace(/\D/g, '')); setCodeVerified(false); }}
                className="mt-1.5 w-full p-2.5 border border-stone-200 rounded-lg"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setCode('');
                setCodeVerified(false);
                handleRequestCode();
              }}
              disabled={!email.trim() || sendingCode || loading}
              className="font-semibold text-[#A34B27] disabled:opacity-50"
            >
              {sendingCode ? 'Sending…' : 'Request a reset code'}
            </button>
            {sentCode && <p role="status">If this email has an account, check your inbox for the latest reset code.</p>}
            <div>
              <label className="block font-semibold text-stone-700 mb-1.5">
                New Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full text-xs p-2.5 pr-10 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center gap-1.5 mt-1.5 text-[11px]">
                <div
                  className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-white ${
                    isPasswordValid ? 'bg-emerald-600' : 'bg-stone-300'
                  }`}
                >
                  <Check className="w-2.5 h-2.5 stroke-3" />
                </div>
                <span className={isPasswordValid ? 'text-emerald-700 font-medium' : 'text-stone-500'}>
                  At least {MIN_PASSWORD_LENGTH} characters
                </span>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1.5">
                Confirm New Password *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Re-type your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full text-xs p-2.5 pr-10 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <div className="flex items-center gap-1.5 mt-1 text-[11px]">
                  <div
                    className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-white ${
                      doPasswordsMatch ? 'bg-emerald-600' : 'bg-red-500'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-3" />
                  </div>
                  <span className={doPasswordsMatch ? 'text-emerald-700 font-medium' : 'text-red-600'}>
                    {doPasswordsMatch ? 'Passwords match' : 'Passwords do not match'}
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || sendingCode || !isPasswordValid || !doPasswordsMatch || !EMAIL_CODE_PATTERN.test(code)}
              className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? 'Saving password...' : 'Update Password'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="max-w-sm mx-auto p-8 text-center text-xs text-stone-500">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
