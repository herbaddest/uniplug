import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminClient } from '@/lib/supabase/server';
import { sendAccountExistsEmail, sendCodeEmail } from '@/lib/email/resend';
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
 * Also used for "Resend code": call again with the same email.
 *
 * An existing unconfirmed account's password is never changed here: anyone can
 * call this route, so the password is set by the browser (auth.updateUser) only
 * after the emailed code has been verified.
 *
 * Responses (status field):
 *   code_sent           new account, code emailed
 *   unconfirmed_resent  account existed but was never confirmed, new code emailed
 *   cooldown            a code was emailed < 60s ago (retryAfter seconds)
 *
 * A confirmed account gets an "account already exists" email and the same
 * code_sent response, so this route never reveals which emails are registered.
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
  try {
    const admin = createAdminClient();
    const existing = await findAuthUserByEmail(admin, email);

    if (existing?.email_confirmed_at) {
      if (secondsUntilResend(existing, 'signup') === 0) {
        const notice = await sendAccountExistsEmail(email, existing.user_metadata?.full_name || 'there');
        if (notice.success) await markCodeSent(admin, existing.id, 'signup');
      }
      return NextResponse.json({ status: 'code_sent' });
    }

    if (existing) {
      const wait = secondsUntilResend(existing, 'signup');
      if (wait > 0) return NextResponse.json({ status: 'cooldown', retryAfter: wait });
    } else {
      if (password.length < 8) {
        return NextResponse.json({ status: 'error', message: 'Password must be at least 8 characters.' }, { status: 400 });
      }
      if (fullName.length < 2 || phone.length < 9) {
        return NextResponse.json(
          { status: 'error', message: 'Please enter your full name and phone number.' },
          { status: 400 }
        );
      }
    }

    // Creates the user if needed and returns a fresh one-time code without sending email.
    const { data, error } = await admin.auth.admin.generateLink({
      type: 'signup',
      email,
      // Ignored by Supabase for an existing user; their stored password is untouched.
      password: existing ? crypto.randomBytes(32).toString('hex') : password,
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
        return NextResponse.json({ status: 'code_sent' });
      }
      return NextResponse.json(
        { status: 'error', message: 'Could not create the account. Please try again.' },
        { status: 400 }
      );
    }

    const name = fullName || data.user.user_metadata?.full_name || 'there';
    const sent = await sendCodeEmail('signup', email, data.properties.email_otp, name);
    if (!sent.success) {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'UniPlug <onboarding@resend.dev>';
      const usingResendTestSender = /@resend\.dev\s*>?$/i.test(fromEmail);

      console.error('Signup email delivery failed:', sent.error);
      return NextResponse.json(
        {
          status: 'error',
          message: usingResendTestSender
            ? 'Email setup is incomplete: verify your sender domain in Resend and set RESEND_FROM_EMAIL.'
            : "We couldn't email your code. Please try again or contact support.",
        },
        { status: 502 }
      );
    }

    await markCodeSent(admin, data.user.id, 'signup');

    // An earlier attempt whose email never went out counts as a fresh sign-up.
    const wasEmailedBefore = existing && lastCodeSentAt(existing, 'signup') !== null;
    return NextResponse.json({ status: wasEmailedBefore ? 'unconfirmed_resent' : 'code_sent' });
  } catch (err: any) {
    console.error('Signup route error:', err);
    return NextResponse.json({ status: 'error', message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
