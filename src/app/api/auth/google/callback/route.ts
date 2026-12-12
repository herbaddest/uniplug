import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { findAuthUserByEmail, isValidEmail, normalizeEmail } from '@/lib/auth/admin-users';
import {
  GOOGLE_OAUTH_COOKIE,
  decodeGoogleOAuthPayload,
  getGoogleCallbackUrl,
  getGoogleOAuthConfig,
  googleOAuthCookieOptions,
  safeStateEqual,
  type GoogleOAuthSource,
} from '@/lib/auth/google-oauth';

interface GoogleIdTokenClaims {
  iss?: string;
  aud?: string | string[];
  exp?: number;
  nonce?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  picture?: string;
}

function redirectToAuth(request: NextRequest, source: GoogleOAuthSource, next: string, error: string) {
  const url = new URL(source === 'register' ? '/auth/register' : '/auth/login', request.nextUrl.origin);
  url.searchParams.set('returnUrl', next);
  url.searchParams.set('error', error);
  const response = NextResponse.redirect(url);
  response.cookies.set(GOOGLE_OAUTH_COOKIE, '', { ...googleOAuthCookieOptions(), maxAge: 0 });
  return response;
}

function decodeIdToken(token: string): GoogleIdTokenClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as GoogleIdTokenClaims;
  } catch {
    return null;
  }
}

function validIdToken(claims: GoogleIdTokenClaims | null, clientId: string, expectedNonce: string) {
  if (!claims) return false;
  const audienceMatches = Array.isArray(claims.aud) ? claims.aud.includes(clientId) : claims.aud === clientId;
  const issuerMatches = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  return Boolean(
    audienceMatches &&
      issuerMatches &&
      claims.exp &&
      claims.exp > Math.floor(Date.now() / 1000) &&
      claims.nonce === expectedNonce &&
      emailVerified &&
      isValidEmail(normalizeEmail(claims.email))
  );
}

export async function GET(request: NextRequest) {
  const config = getGoogleOAuthConfig();
  if (!config) return redirectToAuth(request, 'login', '/', 'google_not_configured');

  const oauthPayload = decodeGoogleOAuthPayload(request.cookies.get(GOOGLE_OAUTH_COOKIE)?.value, config.clientSecret);
  const source = oauthPayload?.source ?? 'login';
  const next = oauthPayload?.next ?? '/';

  if (request.nextUrl.searchParams.get('error')) {
    const cancelled = request.nextUrl.searchParams.get('error') === 'access_denied';
    return redirectToAuth(request, source, next, cancelled ? 'google_cancelled' : 'google_failed');
  }

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');
  if (!code || !state || !oauthPayload || !safeStateEqual(state, oauthPayload.state)) {
    return redirectToAuth(request, source, next, 'google_failed');
  }

  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: getGoogleCallbackUrl(request),
        grant_type: 'authorization_code',
        code_verifier: oauthPayload.codeVerifier,
      }),
      cache: 'no-store',
    });

    if (!tokenResponse.ok) {
      console.error('Google OAuth token exchange failed:', tokenResponse.status);
      return redirectToAuth(request, source, next, 'google_failed');
    }

    const tokenData = (await tokenResponse.json()) as { id_token?: unknown };
    if (typeof tokenData.id_token !== 'string') {
      return redirectToAuth(request, source, next, 'google_failed');
    }

    const claims = decodeIdToken(tokenData.id_token);
    if (!validIdToken(claims, config.clientId, oauthPayload.nonce)) {
      return redirectToAuth(request, source, next, 'google_failed');
    }

    const email = normalizeEmail(claims?.email);
    const displayName = claims?.name?.trim() || email.split('@')[0] || 'User';
    const admin = createAdminClient();
    const existingUser = await findAuthUserByEmail(email);

    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: existingUser
        ? undefined
        : {
            data: {
              full_name: displayName,
              avatar_url: typeof claims?.picture === 'string' ? claims.picture : undefined,
            },
          },
    });

    if (linkError || !linkData.properties?.hashed_token) {
      console.error('Could not create Google sign-in session.');
      return redirectToAuth(request, source, next, 'google_failed');
    }

    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: 'magiclink',
    });

    if (authError || !authData.session) {
      console.error('Could not verify Google sign-in session.');
      return redirectToAuth(request, source, next, 'google_failed');
    }

    const { data: profile } = await admin.from('profiles').select('phone_number').eq('id', authData.session.user.id).maybeSingle();
    const destination = profile?.phone_number?.trim()
      ? next
      : `/auth/complete-profile?returnUrl=${encodeURIComponent(next)}`;

    const response = NextResponse.redirect(new URL(destination, request.nextUrl.origin));
    response.cookies.set(GOOGLE_OAUTH_COOKIE, '', { ...googleOAuthCookieOptions(), maxAge: 0 });
    return response;
  } catch {
    console.error('Google OAuth callback failed.');
    return redirectToAuth(request, source, next, 'google_failed');
  }
}
