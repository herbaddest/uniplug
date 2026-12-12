interface GoogleJwk extends JsonWebKey {
  kid: string;
  alg?: string;
  use?: string;
}

interface GoogleIdTokenPayload {
  iss?: string;
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: boolean;
  exp?: number;
  nonce?: string;
}

let cachedJwks: { keys: GoogleJwk[]; expiresAt: number } | null = null;

function base64UrlToUint8Array(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padding = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
  const binary = atob(base64 + padding);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function decodeJwtPart<T>(part: string): T {
  return JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(part))) as T;
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function getGoogleJwks(): Promise<GoogleJwk[]> {
  if (cachedJwks && Date.now() < cachedJwks.expiresAt) return cachedJwks.keys;

  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!response.ok) throw new Error('Failed to fetch Google signing keys.');

  const cacheControl = response.headers.get('cache-control') ?? '';
  const maxAge = /max-age=(\d+)/i.exec(cacheControl);
  const ttlMs = maxAge ? Number(maxAge[1]) * 1000 : 60 * 60 * 1000;
  const data = (await response.json()) as { keys?: GoogleJwk[] };
  const keys = data.keys ?? [];
  cachedJwks = { keys, expiresAt: Date.now() + ttlMs };
  return keys;
}

export interface VerifiedGoogleUser {
  sub: string;
  email: string;
  nonce: string;
}

export async function verifyGoogleIdToken(
  idToken: string,
  expectedAudience: string,
  expectedNonce: string,
): Promise<VerifiedGoogleUser | null> {
  if (!idToken || !expectedAudience || !expectedNonce) return null;

  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = parts;
  let header: { alg?: string; kid?: string };
  let payload: GoogleIdTokenPayload;
  try {
    header = decodeJwtPart(headerPart);
    payload = decodeJwtPart(payloadPart);
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;
  if (payload.iss !== 'accounts.google.com' && payload.iss !== 'https://accounts.google.com') return null;
  if (payload.aud !== expectedAudience) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) return null;
  if (payload.email_verified !== true) return null;
  if (payload.nonce !== await sha256Hex(expectedNonce)) return null;
  if (!payload.sub || !payload.email) return null;

  const keys = await getGoogleJwks();
  const jwk = keys.find((key) => key.kid === header.kid);
  if (!jwk) return null;

  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const signedData = new TextEncoder().encode(`${headerPart}.${payloadPart}`);
    const signature = base64UrlToUint8Array(signaturePart);
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      signature.buffer.slice(signature.byteOffset, signature.byteOffset + signature.byteLength) as ArrayBuffer,
      signedData.buffer.slice(signedData.byteOffset, signedData.byteOffset + signedData.byteLength) as ArrayBuffer,
    );
    if (!valid) return null;
  } catch {
    return null;
  }

  return {
    sub: payload.sub,
    email: payload.email.trim().toLowerCase(),
    nonce: payload.nonce,
  };
}
