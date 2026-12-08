import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

/**
 * Landing route for the *link* in Supabase emails (sign-up confirmation and
 * password recovery). The 6-digit code in the same email is handled on the
 * register/login pages with verifyOtp; this covers people who click the link.
 *
 * Handles both email-template styles:
 *   ?token_hash=...&type=signup|recovery   (custom template)
 *   ?code=...                               (default PKCE {{ .ConfirmationURL }})
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const code = searchParams.get('code');
  const next = safeNext(searchParams.get('next'));

  const supabase = createClient();
  let errorMessage: string | null = null;

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    errorMessage = error?.message ?? null;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    errorMessage = error?.message ?? null;
  } else {
    errorMessage = searchParams.get('error_description') || 'Invalid or expired link.';
  }

  if (errorMessage) {
    const url = new URL('/auth/login', origin);
    url.searchParams.set('error', errorMessage);
    return NextResponse.redirect(url);
  }

  return NextResponse.redirect(new URL(next, origin));
}

/** Only allow same-site relative redirects. */
function safeNext(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return '/dashboard';
  return next;
}
