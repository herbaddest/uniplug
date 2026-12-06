import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { sendVerificationCodeEmail } from '@/lib/email/resend';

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
    const { email, fullName } = body;

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    // Generate random 6-digit numeric code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
    const codeHash = hashVerificationCode(email, code);

    // Send email via Resend
    const result = await sendVerificationCodeEmail(email.trim(), code, fullName || 'there');
    if (!result.success && process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { error: result.error || 'Failed to send verification email. Please try again.' },
        { status: 500 }
      );
    }

    // Create signed token
    const tokenPayload = `${email.toLowerCase().trim()}|${codeHash}|${expiresAt}`;
    const tokenSignature = crypto
      .createHmac('sha256', getHmacSecret())
      .update(tokenPayload)
      .digest('hex');
    const verificationToken = `${tokenPayload}|${tokenSignature}`;

    return NextResponse.json({
      success: true,
      message: `Verification code sent to ${email.trim()}`,
      verificationToken,
      expiresAt,
    });
  } catch (error: any) {
    console.error('Send code error:', error);
    return NextResponse.json({ error: 'Failed to process verification code.' }, { status: 500 });
  }
}
