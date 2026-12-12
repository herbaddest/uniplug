import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { findAuthUserByEmail, isValidEmail, normalizeEmail } from '@/lib/auth/admin-users';
import { verifyGoogleIdToken } from '@/lib/auth/google-id-token';
import { getSafeReturnUrl } from '@/lib/auth/return-url';
import { consumeRateLimit, getClientIp } from '@/lib/rate-limit';

const NONCE_COOKIE = 'uniplug_google_nonce';
const NONCE_MAX_AGE_SECONDS = 10 * 60;

function googleClientId() {
  return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '';
}

function nonceCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth/google',
    maxAge: NONCE_MAX_AGE_SECONDS,
  };
}

export async function GET() {
  if (!googleClientId()) {
    return NextResponse.json({ ok: false, message: 'Google sign-in is not configured.' }, { status: 503 });
  }

  const nonce = randomBytes(24).toString('base64url');
  const response = NextResponse.json({ nonce }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set(NONCE_COOKIE, nonce, nonceCookieOptions());
  return response;
}

export async function POST(request: NextRequest) {
  const clientId = googleClientId();
  if (!clientId) {
    return NextResponse.json({ ok: false, message: 'Google sign-in is not configured.' }, { status: 503 });
  }

  const nonce = request.cookies.get(NONCE_COOKIE)?.value;
  if (!nonce) {
    return NextResponse.json({ ok: false, message: 'Google sign-in expired. Please try again.' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const credential = typeof body?.credential === 'string' ? body.credential.trim() : '';
  if (!credential) {
    return NextResponse.json({ ok: false, message: 'Google sign-in was cancelled.' }, { status: 400 });
  }

  const returnUrl = getSafeReturnUrl(typeof body?.returnUrl === 'string' ? body.returnUrl : null, '/');

  try {
    const admin = createAdminClient();
    try {
      if (!(await consumeRateLimit(admin, 'google-auth', getClientIp(request), 15, 10 * 60))) {
        return NextResponse.json({ ok: false, message: 'Too many attempts. Try again in a few minutes.' }, { status: 429 });
      }
    } catch (error) {
      console.error('Google sign-in rate-limit check failed:', error instanceof Error ? error.message : 'unknown error');
    }

    const verified = await verifyGoogleIdToken(credential, clientId, nonce);
    const email = normalizeEmail(verified?.email);
    if (!verified || !isValidEmail(email)) {
      return NextResponse.json({ ok: false, message: 'Google sign-in could not be verified. Please try again.' }, { status: 401 });
    }

    // Google is authoritative for Gmail addresses. A verified third-party email
    // may have changed owners since Google verified it, so never create or link
    // a local account from that claim alone.
    if (!email.endsWith('@gmail.com') && !email.endsWith('@googlemail.com')) {
      return NextResponse.json({ ok: false, message: 'For a non-Gmail address, sign in with email and password or use password recovery.' }, { status: 403 });
    }

    const existingUser = await findAuthUserByEmail(email);
    if (existingUser && !existingUser.email_confirmed_at) {
      const { error: confirmError } = await admin.auth.admin.updateUserById(existingUser.id, { email_confirm: true });
      if (confirmError) {
        console.error('Could not confirm Google account email.');
        return NextResponse.json({ ok: false, message: 'Google sign-in failed. Please try again.' }, { status: 502 });
      }
    }

    if (!existingUser) {
      const { error: createError } = await admin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: { full_name: email.split('@')[0] || 'User' },
      });
      if (createError && createError.code !== 'email_exists') {
        console.error('Could not create Google account.');
        return NextResponse.json({ ok: false, message: 'Google sign-in failed. Please try again.' }, { status: 502 });
      }
    }

    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });

    if (linkError || !linkData.properties?.hashed_token) {
      console.error('Could not create Google sign-in session.');
      return NextResponse.json({ ok: false, message: 'Google sign-in failed. Please try again.' }, { status: 502 });
    }

    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: 'magiclink',
    });

    if (authError || !authData.session) {
      console.error('Could not verify Google sign-in session.');
      return NextResponse.json({ ok: false, message: 'Google sign-in failed. Please try again.' }, { status: 502 });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('phone_number')
      .eq('id', authData.session.user.id)
      .maybeSingle();
    if (profileError) {
      return NextResponse.json({ ok: false, message: 'Could not load your profile. Please try again.' }, { status: 500 });
    }

    const response = NextResponse.json({
      ok: true,
      needsOnboarding: !profile?.phone_number?.trim(),
      returnUrl,
    });
    response.cookies.set(NONCE_COOKIE, '', { ...nonceCookieOptions(), maxAge: 0 });
    return response;
  } catch {
    console.error('Google sign-in failed.');
    return NextResponse.json({ ok: false, message: 'Google sign-in failed. Please try again.' }, { status: 500 });
  }
}
