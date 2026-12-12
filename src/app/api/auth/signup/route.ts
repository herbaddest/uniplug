import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { consumeRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendCodeEmail } from '@/lib/email/resend';
import { CODE_COOLDOWN_SECONDS, findAuthUserByEmail, isValidEmail, normalizeEmail, reserveCodeRequest } from '@/lib/auth/admin-users';

function normalizePhone(value: unknown) {
  if (typeof value !== 'string' || !/^\+?[\d ()-]{9,30}$/.test(value.trim())) return '';
  const phone = value.trim().replace(/[ ()-]/g, '');
  return /^\+?\d{9,15}$/.test(phone) ? phone : '';
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  if (!isValidEmail(email)) {
    return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
  }

  const fullName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
  const phone = normalizePhone(body?.phone);
  const whatsapp = normalizePhone(body?.whatsapp || phone);
  const isResend = body?.fullName === undefined;
  if (!isResend && (fullName.length < 2 || fullName.length > 120 || !phone || !whatsapp || body?.acceptedTerms !== true)) {
    return NextResponse.json({ message: 'Enter a valid name and phone number, and accept the terms.' }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    if (!(await consumeRateLimit(admin, 'auth-code-signup', getClientIp(request), 5, 15 * 60))) {
      return NextResponse.json({ message: 'Too many requests. Try again in a few minutes.' }, { status: 429 });
    }

    const existing = await findAuthUserByEmail(email);
    if (existing?.email_confirmed_at) {
      return NextResponse.json({
        code: 'account_exists',
        message: 'This email already has a UniPlug account. Sign in or reset your password instead.',
      }, { status: 409 });
    }

    if (!(await reserveCodeRequest(admin, email, 'signup'))) {
      return NextResponse.json({ success: true, retryAfter: CODE_COOLDOWN_SECONDS });
    }

    if (isResend && !existing) return NextResponse.json({ success: true });

    const { data, error } = await admin.auth.admin.generateLink({
      type: 'signup',
      email,
      password: randomBytes(32).toString('hex'),
      options: existing ? undefined : {
        data: { full_name: fullName, phone_number: phone, whatsapp_number: whatsapp, terms_version: '1.0' },
      },
    });
    if (error?.code === 'email_exists') return NextResponse.json({ success: true });
    if (error || !data.properties?.email_otp) throw new Error('Supabase could not issue a signup code.');

    const sent = await sendCodeEmail('signup', email, data.properties.email_otp);
    if (!sent.success) {
      console.error('Signup email delivery failed:', sent.error);
      return NextResponse.json({ message: 'Could not email your code. Try again shortly.' }, { status: 502 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Signup route error:', error);
    return NextResponse.json({ message: 'Could not send a signup code. Try again shortly.' }, { status: 503 });
  }
}
