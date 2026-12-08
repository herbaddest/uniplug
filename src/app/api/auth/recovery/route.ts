import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { sendCodeEmail } from '@/lib/email/resend';
import {
  findAuthUserByEmail,
  isValidEmail,
  markCodeSent,
  normalizeEmail,
  secondsUntilResend,
} from '@/lib/auth/admin-users';

export const dynamic = 'force-dynamic';

/**
 * Forgot password: emails a reset code through Resend. Supabase generates the
 * code (admin.generateLink type 'recovery') but sends nothing. The browser
 * confirms it with supabase.auth.verifyOtp({ type: 'recovery' }) and then sets
 * the new password with supabase.auth.updateUser.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body.email);

  if (!isValidEmail(email)) {
    return NextResponse.json({ status: 'error', message: 'Please enter a valid email address.' }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const user = await findAuthUserByEmail(admin, email);
    if (!user) {
      return NextResponse.json(
        { status: 'not_found', message: 'No account found with this email.' },
        { status: 404 }
      );
    }

    const wait = secondsUntilResend(user, 'recovery');
    if (wait > 0) {
      return NextResponse.json({ status: 'cooldown', retryAfter: wait });
    }

    const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email });
    if (error || !data.properties?.email_otp) {
      return NextResponse.json(
        { status: 'error', message: error?.message || 'Could not create a reset code. Please try again.' },
        { status: 400 }
      );
    }

    const sent = await sendCodeEmail('recovery', email, data.properties.email_otp, user.user_metadata?.full_name || 'there');
    if (!sent.success) {
      return NextResponse.json(
        { status: 'error', message: `We couldn't email your code: ${sent.error}` },
        { status: 502 }
      );
    }

    await markCodeSent(admin, user.id, 'recovery');
    return NextResponse.json({ status: 'sent' });
  } catch (err: any) {
    console.error('Recovery route error:', err);
    return NextResponse.json({ status: 'error', message: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
