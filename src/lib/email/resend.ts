import { Resend } from 'resend';

type CodeKind = 'signup' | 'recovery';

export async function sendCodeEmail(kind: CodeKind, to: string, code: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) {
    return { success: false, error: 'Resend sender credentials are missing.' };
  }
  if (!/^\d{6,10}$/.test(code)) {
    return { success: false, error: 'Supabase returned an invalid email code.' };
  }

  const purpose = kind === 'signup' ? 'confirm your UniPlug account' : 'reset your UniPlug password';
  try {
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to,
      subject: kind === 'signup' ? 'Confirm your UniPlug account' : 'Reset your UniPlug password',
      text: `Enter ${code} to ${purpose}. Do not share this code. If you did not make this request, ignore this email.`,
    });
    return error ? { success: false, error: error.message } : { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Email delivery failed.' };
  }
}
