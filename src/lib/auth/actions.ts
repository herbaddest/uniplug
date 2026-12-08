'use client';

/**
 * Email + password auth, built only on:
 *   signUp / verifyOtp / resend / signInWithPassword /
 *   resetPasswordForEmail / updateUser / signOut
 * No signInWithOtp and no magic links for sign-up or login.
 */
import type { AuthError } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';

export const ACCOUNT_EXISTS_MESSAGE =
  'An account with this email already exists. Sign in or reset your password.';

/** Parses "For security purposes, you can only request this after 42 seconds." */
export function retryAfterSeconds(error: { message?: string } | null | undefined): number | undefined {
  const m = /after (\d+) seconds?/i.exec(error?.message || '');
  return m ? parseInt(m[1], 10) : undefined;
}

function origin() {
  return typeof window !== 'undefined' ? window.location.origin : '';
}

function confirmUrl(next: string) {
  return `${origin()}/auth/confirm?next=${encodeURIComponent(next)}`;
}

// ---------------------------------------------------------------- SIGN UP

export type SignUpResult =
  /** New account: a confirmation code was emailed. */
  | { status: 'code_sent' }
  /** Account exists but was never confirmed: a fresh code was emailed. */
  | { status: 'unconfirmed_resent'; retryAfter?: number }
  /** Account exists and is confirmed: nothing was sent. */
  | { status: 'exists' }
  /** Project has confirmation turned off: user is signed in already. */
  | { status: 'signed_in' }
  | { status: 'error'; message: string; retryAfter?: number };

export async function signUpWithPassword(input: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  whatsapp?: string;
  returnUrl?: string;
}): Promise<SignUpResult> {
  const supabase = createClient();
  const email = input.email.trim();
  const phone = input.phone.trim();

  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        phone,
        // The handle_new_user trigger reads these keys into public.profiles.
        phone_number: phone,
        whatsapp_number: (input.whatsapp || phone).trim(),
        terms_version: '1.0',
      },
      emailRedirectTo: confirmUrl(input.returnUrl || '/dashboard'),
    },
  });

  if (error) {
    // Returned instead of the empty-identities user when confirmation is off.
    if (error.code === 'user_already_exists' || /already (registered|exists)/i.test(error.message)) {
      return { status: 'exists' };
    }
    // Per-address cooldown: a code was emailed to this (unconfirmed) address
    // within the last minute, so it is still valid.
    const retryAfter = retryAfterSeconds(error);
    if (retryAfter !== undefined) {
      return { status: 'unconfirmed_resent', retryAfter };
    }
    return { status: 'error', message: error.message };
  }

  const user = data.user;
  if (!user) {
    return { status: 'error', message: 'Sign up failed. Please try again.' };
  }

  // Existing, confirmed email: Supabase returns an obfuscated user with no
  // identities and sends no email. Never show the code screen for this.
  if (!user.identities || user.identities.length === 0) {
    return { status: 'exists' };
  }

  if (data.session) {
    return { status: 'signed_in' };
  }

  // Existing but unconfirmed: signUp() re-sends the confirmation code itself
  // (that's why we don't call resend() here; a second send would be
  // rate-limited). We tell the two cases apart by the account's age: a brand
  // new user's code is sent the moment the account is created.
  const createdAt = Date.parse(user.created_at);
  const sentAt = user.confirmation_sent_at ? Date.parse(user.confirmation_sent_at) : createdAt;
  if (sentAt - createdAt > 30_000) {
    return { status: 'unconfirmed_resent' };
  }

  return { status: 'code_sent' };
}

export async function verifySignupCode(email: string, token: string) {
  const supabase = createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'signup',
  });
  return { user: data.user, error };
}

export async function resendSignupCode(email: string, returnUrl = '/dashboard') {
  const supabase = createClient();
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: confirmUrl(returnUrl) },
  });
  return { error, retryAfter: retryAfterSeconds(error) };
}

// ---------------------------------------------------------------- LOGIN

export async function signInWithPassword(email: string, password: string) {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  return {
    user: data.user,
    error,
    // Supabase's message is "Email not confirmed" for this case.
    unconfirmed: isEmailNotConfirmed(error),
  };
}

function isEmailNotConfirmed(error: AuthError | null) {
  return !!error && (error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message));
}

// ---------------------------------------------------------------- PASSWORD RESET

export async function requestPasswordReset(email: string) {
  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: confirmUrl('/auth/reset-password'),
  });
  return { error, retryAfter: retryAfterSeconds(error) };
}

export async function verifyRecoveryCode(email: string, token: string) {
  const supabase = createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'recovery',
  });
  return { user: data.user, error };
}

export async function updatePassword(password: string) {
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password });
  return { error };
}
