import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

export const GOOGLE_OAUTH_COOKIE = 'uniplug_google_oauth';

export type GoogleOAuthSource = 'login' | 'register';

export interface GoogleOAuthPayload {
  state: string;
  codeVerifier: string;
  nonce: string;
  next: string;
  source: GoogleOAuthSource;
}

interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
}

export function getGoogleOAuthConfig(): GoogleOAuthConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function getGoogleCallbackUrl(request: NextRequest) {
  return `${request.nextUrl.origin}/api/auth/google/callback`;
}

export function createPkcePair() {
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
  return { codeVerifier, codeChallenge };
}

export function createOAuthNonce() {
  return randomBytes(24).toString('base64url');
}

export function encodeGoogleOAuthPayload(payload: GoogleOAuthPayload, secret: string) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

export function decodeGoogleOAuthPayload(value: string | undefined, secret: string): GoogleOAuthPayload | null {
  if (!value) return null;
  const [encoded, signature, extra] = value.split('.');
  if (!encoded || !signature || extra) return null;

  const expected = createHmac('sha256', secret).update(encoded).digest('base64url');
  const suppliedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<GoogleOAuthPayload>;
    if (
      typeof payload.state !== 'string' ||
      typeof payload.codeVerifier !== 'string' ||
      typeof payload.nonce !== 'string' ||
      typeof payload.next !== 'string' ||
      (payload.source !== 'login' && payload.source !== 'register')
    ) {
      return null;
    }
    return payload as GoogleOAuthPayload;
  } catch {
    return null;
  }
}

export function googleOAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth/google',
    maxAge: 10 * 60,
  };
}

export function safeStateEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}
