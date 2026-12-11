'use client';

import { createClient } from '@/lib/supabase/client';

export const MIN_PASSWORD_LENGTH = 8;
export const EMAIL_CODE_PATTERN = /^\d{6,10}$/;
export const RECOVERY_EMAIL_KEY = 'uniplug_recovery_email';

type CodeRequestResult = { success: true; retryAfter?: number } | { success: false; error: string };

async function requestCode(path: string, input: Record<string, unknown>): Promise<CodeRequestResult> {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const result = await response.json().catch(() => null);
    if (response.ok && result?.success === true) return { success: true, retryAfter: result.retryAfter };
    return { success: false, error: result?.message || 'Could not send a code. Try again.' };
  } catch {
    return { success: false, error: 'Network error. Check your connection and try again.' };
  }
}

export function requestSignupCode(input: {
  email: string;
  fullName?: string;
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
) {
  const supabase = createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type });
  if (error || !data.session) return { success: false, error: 'Invalid or expired code. Request a new one.' };

  const { error: passwordError } = await supabase.auth.updateUser({ password });
  if (passwordError) {
    await supabase.auth.signOut({ scope: 'local' });
    return { success: false, error: 'Could not set your password. Request a password reset code to try again.' };
  }
  return { success: true };
}
