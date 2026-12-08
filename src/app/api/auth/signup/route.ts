import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { sendCodeEmail } from '@/lib/email/resend';
import {
  findAuthUserByEmail,
  isValidEmail,
  lastCodeSentAt,
  markCodeSent,
  normalizeEmail,
  secondsUntilResend,
} from '@/lib/auth/admin-users';

export const dynamic = 'force-dynamic';

/**
 * Creates the account (unconfirmed) and emails the confirmation code through
 * Resend. Supabase generates the code (admin.generateLink) but sends nothing,
 * so Supabase's email rate limit never applies. The browser then confirms it
 * with supabase.auth.verifyOtp({ type: 'signup' }).
 *
 * Also used for "Resend code": call again with the same email + password.
 *
 * Responses (status field):
 *   code_sent           new account, code emailed
 *   unconfirmed_resent  account existed but was never confirmed, new code emailed
 *   cooldown            a code was emailed < 60s ago (retryAfter seconds)
 *   exists              confirmed account already uses this email, nothing sent
 *   error               message explains
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const password = String(body.password ?? '');
  const fullName = String(body.fullName ?? '').trim();
  const phone = String(body.phone ?? '').trim();
  const whatsapp = String(body.whatsapp || phone).trim();

  if (!isValidEmail(email)) {
    return NextResponse.json({ status: 'error', message: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ status: 'error', message: 'Password must be at least 6 characters.' }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const existing = await findAuthUserByEmail(admin, email);

    if (existing?.email_confirmed_at) {
      return NextResponse.json({ status: 'exists' });
    }

    if (existing) {
      const wait = secondsUntilResend(existing, 'signup');
      if (wait > 0) return NextResponse.json({ status: 'cooldown', retryAfter: wait });
    } else if (fullName.length < 2 || phone.length < 9) {
      return NextResponse.json(
        { status: 'error', message: 'Please enter your full name and phone number.' },
        { status: 400 }
      );
    }

    // Creates the user if needed and returns a fresh one-time code without sending email.
    const { data, error } = await admin.auth.admin.generateLink({
      type: 'signup',
      email,
      password,
      options: existing
        ? undefined
        : {
            data: {
              full_name: fullName,
              phone,
              // The handle_new_user trigger reads these into public.profiles.
              phone_number: phone,
              whatsapp_number: whatsapp,
              terms_version: '1.0',
            },
          },
    });

    if (error || !data?.user || !data.properties?.email_otp) {
      if (error && (error.code === 'email_exists' || /already been registered|already registered/i.test(error.message))) {
        return NextResponse.json({ status: 'exists' });
      }
      return NextResponse.json(
        { status: 'error', message: error?.message || 'Could not create the account. Please try again.' },
        { status: 400 }
      );
    }

    const name = fullName || data.user.user_metadata?.full_name || 'there';
    const sent = await sendCodeEmail('signup', email, data.properties.email_otp, name);
    if (!sent.success) {
      return NextResponse.json(
        { status: 'error', message: `We couldn't email your code: ${sent.error}` },
        { status: 502 }
      );
    }

    // For a re-registration, the password typed most recently is the one that works.
    await markCodeSent(admin, data.user.id, 'signup', existing ? { password } : {});

    // An earlier attempt whose email never went out counts as a fresh sign-up.
    const wasEmailedBefore = existing && lastCodeSentAt(existing, 'signup') !== null;
    return NextResponse.json({ status: wasEmailedBefore ? 'unconfirmed_resent' : 'code_sent' });
  } catch (err: any) {
    console.error('Signup route error:', err);
    return NextResponse.json({ status: 'error', message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
