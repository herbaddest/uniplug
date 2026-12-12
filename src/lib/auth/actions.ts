'use client';

import { createClient } from '@/lib/supabase/client';

export const MIN_PASSWORD_LENGTH = 8;
export const EMAIL_CODE_PATTERN = /^\d{6,10}$/;
export const RECOVERY_EMAIL_KEY = 'uniplug_recovery_email';

type CodeRequestResult =
  | { success: true; retryAfter?: number }
  | { success: false; error: string; code?: string };
type PasswordResult = { success: true } | { success: false; error: string; verified?: boolean };

async function requestCode(path: string, input: Record<string, unknown>): Promise<CodeRequestResult> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const result = await response.json().catch(() => null);
    if (response.ok && result?.success === true) return { success: true, retryAfter: result.retryAfter };
    return {
      success: false,
      error: result?.message || 'Could not send a code. Try again.',
      code: typeof result?.code === 'string' ? result.code : undefined,
    };
  } catch {
    return { success: false, error: 'Network error. Check your connection and try again.' };
  }
}

export function requestSignupCode(input: {
  email: string;
  fullName?: string;
  password?: string;
  phone?: string;
  whatsapp?: string;
  acceptedTerms?: boolean;
}) {
  return requestCode('/api/auth/signup', input);
}

export function requestPasswordReset(email: string) {
  return requestCode('/api/auth/recovery', { email });
}

export async function setPasswordWithCode(
  type: 'signup' | 'recovery',
  email: string,
  token: string,
  password: string,
  alreadyVerified = false,
): Promise<PasswordResult> {
  const supabase = createClient();

  if (!alreadyVerified) {
    // A stale session for another account must not be used to update this user.
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
    const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type });
    if (error || !data.session) {
      if (error?.code === 'otp_expired') return { success: false, error: 'This code is invalid, expired, or already used. Request a new code and use the latest email.' };
      if (error?.status === 429) return { success: false, error: 'Too many attempts. Please wait and try again.' };
      return { success: false, error: 'Could not verify your code. Check your connection and try again.' };
    }
  } else {
    // Never apply a retry to a different account if the session changed in another tab.
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.email?.trim().toLowerCase() !== email.trim().toLowerCase()) {
      return { success: false, error: 'Your verification session ended. Request a new reset code to continue.' };
    }
  }

  const { error: passwordError } = await supabase.auth.updateUser({ password });
  if (passwordError) {
    const code = passwordError.code ?? '';
    const message = passwordError.message ?? '';

    // The requested password is already in use for this account, so the update
    // effectively succeeded. This commonly happens after a retried submission.
    if (code === 'same_password' || /different from the old password/i.test(message)) {
      return { success: true };
    }

    if (code === 'weak_password' || /password.*(weak|characters|characters long)/i.test(message)) {
      return {
        success: false,
        verified: true,
        error: message || `That password is too weak. Use at least ${MIN_PASSWORD_LENGTH} characters with a mix of letters, numbers, and symbols.`,
      };
    }

    if (code === 'reauthentication_needed') {
      return { success: false, error: 'For security, request a new code and try again.' };
    }

    return {
      success: false,
      verified: true,
      error: message ? `Could not set your password: ${message}` : 'Could not set your password. Please try again.',
    };
  }
  return { success: true };
}
