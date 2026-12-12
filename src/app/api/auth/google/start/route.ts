import { NextResponse, type NextRequest } from 'next/server';
import { getSafeReturnUrl } from '@/lib/auth/return-url';
import {
  GOOGLE_OAUTH_COOKIE,
  createOAuthNonce,
  createPkcePair,
  encodeGoogleOAuthPayload,
  getGoogleCallbackUrl,
  getGoogleOAuthConfig,
  googleOAuthCookieOptions,
  type GoogleOAuthSource,
} from '@/lib/auth/google-oauth';
import { randomBytes } from 'node:crypto';

export async function GET(request: NextRequest) {
  const source: GoogleOAuthSource = request.nextUrl.searchParams.get('source') === 'register' ? 'register' : 'login';
  const next = getSafeReturnUrl(request.nextUrl.searchParams.get('next'), '/');
  const authPath = source === 'register' ? '/auth/register' : '/auth/login';
  const config = getGoogleOAuthConfig();

  if (!config) {
    const errorUrl = new URL(authPath, request.nextUrl.origin);
    errorUrl.searchParams.set('returnUrl', next);
    errorUrl.searchParams.set('error', 'google_not_configured');
    return NextResponse.redirect(errorUrl);
  }

  const state = randomBytes(24).toString('base64url');
  const nonce = createOAuthNonce();
  const { codeVerifier, codeChallenge } = createPkcePair();
  const payload = encodeGoogleOAuthPayload({ state, codeVerifier, nonce, next, source }, config.clientSecret);

  const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleUrl.searchParams.set('client_id', config.clientId);
  googleUrl.searchParams.set('redirect_uri', getGoogleCallbackUrl(request));
  googleUrl.searchParams.set('response_type', 'code');
  googleUrl.searchParams.set('scope', 'openid email profile');
  googleUrl.searchParams.set('state', state);
  googleUrl.searchParams.set('nonce', nonce);
  googleUrl.searchParams.set('code_challenge', codeChallenge);
  googleUrl.searchParams.set('code_challenge_method', 'S256');
  googleUrl.searchParams.set('prompt', 'select_account');

  const response = NextResponse.redirect(googleUrl);
  response.cookies.set(GOOGLE_OAUTH_COOKIE, payload, googleOAuthCookieOptions());
  return response;
}
