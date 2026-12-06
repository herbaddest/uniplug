import { NextResponse } from 'next/server';
import crypto from 'crypto';

function getHmacSecret(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || 'uniplug-verification-secret-salt';
}

function hashVerificationCode(email: string, code: string): string {
  return crypto
    .createHmac('sha256', getHmacSecret())
    .update(`${email.toLowerCase().trim()}:${code}`)
    .digest('hex');
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, code, verificationToken } = body;

    if (!code || !verificationToken || !email) {
      return NextResponse.json({ error: 'Missing verification parameters.' }, { status: 400 });
    }

    const parts = verificationToken.split('|');
    if (parts.length !== 4) {
      return NextResponse.json({ error: 'Invalid verification token.' }, { status: 400 });
    }

    const [tokenEmail, tokenCodeHash, expiresAtStr, tokenSignature] = parts;

    // Verify token signature
    const tokenPayload = `${tokenEmail}|${tokenCodeHash}|${expiresAtStr}`;
    const expectedSignature = crypto
      .createHmac('sha256', getHmacSecret())
      .update(tokenPayload)
      .digest('hex');

    if (tokenSignature !== expectedSignature) {
      return NextResponse.json({ error: 'Tampered or invalid verification code.' }, { status: 400 });
    }

    // Verify email match
    if (tokenEmail !== email.toLowerCase().trim()) {
      return NextResponse.json({ error: 'Email does not match verification session.' }, { status: 400 });
    }

    // Check expiry
    const expiresAt = parseInt(expiresAtStr, 10);
    if (Date.now() > expiresAt) {
      return NextResponse.json(
        { error: 'Verification code has expired. Please request a new code.' },
        { status: 400 }
      );
    }

    // Check code hash
    const inputHash = hashVerificationCode(email, code.trim());
    if (inputHash !== tokenCodeHash) {
      return NextResponse.json(
        { error: 'Incorrect verification code. Please check your email and try again.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, verified: true });
  } catch (error: any) {
    console.error('Verify code error:', error);
    return NextResponse.json({ error: 'Verification failed.' }, { status: 500 });
  }
}
