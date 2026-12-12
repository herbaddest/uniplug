'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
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
import { EMAIL_CODE_PATTERN, MIN_PASSWORD_LENGTH, RECOVERY_EMAIL_KEY, requestSignupCode, setPasswordWithCode } from '@/lib/auth/actions';
import { getSafeReturnUrl } from '@/lib/auth/return-url';
import GoogleAuthButton from '@/components/auth/GoogleAuthButton';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = getSafeReturnUrl(searchParams.get('returnUrl'), '/');

  // Step 1: Form details, Step 2: Verify 6-digit email code
  const [step, setStep] = useState<'form' | 'verify'>('form');

  // Form fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [useSeparateWhatsApp, setUseSeparateWhatsApp] = useState(false);
  const [whatsAppNumber, setWhatsAppNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Verification code fields
  const [enteredCode, setEnteredCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Status state
  const [error, setError] = useState('');
  const [resendSuccess, setResendSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [accountExists, setAccountExists] = useState(false);
  const [codeVerified, setCodeVerified] = useState(false);
  const verifyLockRef = useRef(false);

  // Cooldown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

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
    if (step === 'verify') {
      setStep('form');
      setCodeVerified(false);
      setError('');
      return;
    }
    if (typeof window !== 'undefined' && window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host) && !document.referrer.includes('/auth/')) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const isPasswordValid = password.length >= MIN_PASSWORD_LENGTH;
  const doPasswordsMatch = password.length > 0 && password === confirmPassword;

  // Step 1: Submit registration details & initiate email code dispatch
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setAccountExists(false);
    setResendSuccess('');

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
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please retype your password.');
      return;
    }

    if (!agreedToTerms) {
      setError('You must accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);

    const res = await requestSignupCode({
      fullName: fullName.trim(),
      password,
      email: email.trim(),
      phone: phone.trim(),
      whatsapp: useSeparateWhatsApp && whatsAppNumber.trim() ? whatsAppNumber.trim() : phone.trim(),
      acceptedTerms: agreedToTerms,
    });

    setLoading(false);

    if (res.success) {
      setResendCooldown(res.retryAfter ?? 60);
      setEnteredCode('');
      setCodeVerified(false);
      setStep('verify');
    } else {
      setAccountExists(res.code === 'account_exists');
      setError(res.error);
    }
  };

  // Resend 6-digit code
  const handleResend = async () => {
    if (resendCooldown > 0 || loading) return;
    setError('');
    setAccountExists(false);
    setResendSuccess('');
    setLoading(true);

    const res = await requestSignupCode({ email: email.trim() });
    setLoading(false);

    if (res.success) {
      setResendCooldown(res.retryAfter ?? 60);
      setEnteredCode('');
      setCodeVerified(false);
      setResendSuccess('Check your inbox for the latest confirmation code.');
    } else {
      setAccountExists(res.code === 'account_exists');
      setError(res.error || 'Failed to resend code. Please try again in a moment.');
    }
  };

  // Step 2: Verify 6-digit code & complete registration
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyLockRef.current) return;
    setError('');

    if (codeVerified && (!isPasswordValid || !doPasswordsMatch)) {
      setError('Enter matching passwords with at least 8 characters.');
      return;
    }

    const cleanCode = enteredCode.trim().replace(/\D/g, '');
    if (!EMAIL_CODE_PATTERN.test(cleanCode)) {
      setError('Please enter the full numeric code from your email.');
      return;
    }

    verifyLockRef.current = true;
    setLoading(true);

    try {
      const result = await setPasswordWithCode('signup', email, cleanCode, password, codeVerified);
      if (result.success) {
        try { sessionStorage.removeItem('uniplug_register_draft'); } catch {}
        router.replace(returnUrl);
      } else {
        if (result.verified) setCodeVerified(true);
        setError(result.error || 'Could not verify your code. Try again.');
      }
    } catch {
      setError('Could not complete signup. Check your connection and try again.');
    } finally {
      verifyLockRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="mobile-page min-h-[85vh] flex items-center justify-center px-4 py-8 sm:py-12 max-md:min-h-0">
      <div className="mobile-stack w-full max-w-md bg-white border border-stone-200/90 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6 max-md:p-3">
        {/* Top bar */}
        <div className="flex items-center pb-3 border-b border-stone-100 max-md:pb-2">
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
          <img
            src="/brand/uniplug-mark.png"
            alt="UniPlug"
            width={40}
            height={40}
            className="mx-auto h-10 w-10 rounded-xl object-cover shadow-xs max-md:h-8 max-md:w-8"
          />
          <h1 className="text-xl font-bold text-[#242B32] tracking-tight">
            {step === 'verify' ? 'Verify your email' : 'Create an account'}
          </h1>
          <p className="mobile-secondary text-xs text-stone-500">
            {step === 'verify'
              ? 'Check your inbox to finish signing up or sign in if you already have an account.'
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
            {accountExists && (
              <div className="flex flex-wrap gap-2 pl-6">
                <Link
                  href={`/auth/login${returnUrl ? `?returnUrl=${encodeURIComponent(returnUrl)}` : ''}`}
                  className="rounded-md border border-red-300 bg-white px-3 py-1.5 font-bold text-red-700 hover:bg-red-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/reset-password"
                  onClick={() => {
                    try { sessionStorage.setItem(RECOVERY_EMAIL_KEY, email.trim().toLowerCase()); } catch {}
                  }}
                  className="rounded-md border border-red-300 bg-white px-3 py-1.5 font-bold text-red-700 hover:bg-red-100"
                >
                  Reset password
                </Link>
              </div>
            )}

          </div>
        )}

        {resendSuccess && (
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{resendSuccess}</span>
          </div>
        )}

        {/* STEP 1: REGISTRATION FORM */}
        {step === 'form' && <GoogleAuthButton returnUrl={returnUrl} />}
        {step === 'form' && (
          <form onSubmit={handleRegisterSubmit} className="mobile-stack space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Full name *
              </label>
              <input
                type="text"
                required
                autoComplete="name"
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
                autoComplete="tel"
                placeholder="e.g. 0712 345 678"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  saveDraft({ phone: e.target.value });
                }}
                className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
              />
              <p className="mt-1 text-stone-500">Private unless you enable contact sharing in settings.</p>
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
                  setAccountExists(false);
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
                  placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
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
                  At least {MIN_PASSWORD_LENGTH} characters
                </span>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Confirm Password *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Re-type your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full text-xs p-2.5 pr-10 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                  title={showConfirmPassword ? 'Hide password' : 'Show password'}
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
              disabled={loading || (confirmPassword.length > 0 && !doPasswordsMatch)}
              className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Creating account...' : 'Create account'}</span>
            </button>
          </form>
        )}

        {/* STEP 2: 6-DIGIT CODE VERIFICATION ENTRY */}
        {step === 'verify' && (
          <form onSubmit={handleVerifyCode} className="mobile-stack space-y-4 text-xs">
            <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 text-center space-y-1">
              <Mail className="w-5 h-5 text-[#D97745] mx-auto mb-1" />
              <p className="text-stone-700 text-xs">
                Enter the confirmation code for:
              </p>
              <p className="font-bold text-[#242B32] text-xs">{email.trim()}</p>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1.5 text-center">
                Verification Code
              </label>
              <input
                type="text"
                required
                maxLength={10}
                autoComplete="one-time-code"
                autoFocus
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="123456"
                value={enteredCode}
                onChange={(e) => { setEnteredCode(e.target.value.replace(/\D/g, '')); setCodeVerified(false); }}
                className="w-full text-center text-2xl font-mono font-bold tracking-widest p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] focus:ring-1 focus:ring-[#D97745]"
              />
              <p className="text-[11px] text-stone-400 text-center mt-1">
                Use the most recent code sent to your email.
              </p>
            </div>

            {codeVerified && (
              <div className="space-y-2">
                <p className="text-stone-700">Your email is verified. Choose a different password and try again; you do not need another code.</p>
                <label className="block font-semibold text-stone-700">New password
                  <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full p-2.5 border border-stone-200 rounded-lg" />
                </label>
                <label className="block font-semibold text-stone-700">Confirm password
                  <input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-1 w-full p-2.5 border border-stone-200 rounded-lg" />
                </label>
              </div>
            )}
            <button
              type="submit"
              disabled={loading || !EMAIL_CODE_PATTERN.test(enteredCode)}
              className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Verifying...' : 'Verify & Enter Marketplace'}</span>
            </button>

            {/* Resend button */}
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={handleResend}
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
