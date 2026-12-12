import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { consumeRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendCodeEmail } from '@/lib/email/resend';
import { CODE_COOLDOWN_SECONDS, findAuthUserByEmail, isValidEmail, normalizeEmail, reserveCodeRequest } from '@/lib/auth/admin-users';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  if (!isValidEmail(email)) {
    return NextResponse.json({ message: 'Please enter a valid email address.' }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    if (!(await consumeRateLimit(admin, 'auth-code-recovery', getClientIp(request), 5, 15 * 60))) {
      return NextResponse.json({ message: 'Too many requests. Try again in a few minutes.' }, { status: 429 });
    }
    if (!(await reserveCodeRequest(admin, email, 'recovery'))) {
      return NextResponse.json({ success: true, retryAfter: CODE_COOLDOWN_SECONDS });
    }
    if (!(await findAuthUserByEmail(email))) return NextResponse.json({ success: true });

    const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email });
    if (error || !data.properties?.email_otp) throw new Error('Supabase could not issue a recovery code.');

    const sent = await sendCodeEmail('recovery', email, data.properties.email_otp);
    if (!sent.success) {
      console.error('Recovery email delivery failed:', sent.error);
      return NextResponse.json({ message: 'Could not email your code. Try again shortly.' }, { status: 502 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Recovery route error:', error);
    return NextResponse.json({ message: 'Could not send a reset code. Try again shortly.' }, { status: 503 });
  }
}
