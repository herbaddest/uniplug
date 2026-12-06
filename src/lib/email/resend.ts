import { Resend } from 'resend';

export function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.includes('placeholder')) {
    return null;
  }
  return new Resend(apiKey);
}

export async function sendVerificationCodeEmail(
  toEmail: string,
  code: string,
  fullName: string
): Promise<{ success: boolean; error?: string }> {
  const resend = getResendClient();
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'UniPlug <onboarding@resend.dev>';

  if (!resend) {
    // Development mode fallback when RESEND_API_KEY is not yet added
    console.log(`\n========================================`);
    console.log(`[RESEND EMAIL PREVIEW]`);
    console.log(`To: ${toEmail} (${fullName})`);
    console.log(`Your 6-digit verification code: ${code}`);
    console.log(`========================================\n`);
    return { success: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      subject: `Your UniPlug Verification Code is ${code}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #ffffff;">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background-color: #D97745; color: #ffffff; width: 44px; height: 44px; line-height: 44px; border-radius: 10px; font-weight: 900; font-size: 18px;">UP</div>
            <h2 style="color: #242B32; margin-top: 12px; margin-bottom: 4px; font-size: 20px;">Welcome to UniPlug</h2>
            <p style="color: #78716c; font-size: 13px; margin: 0;">Kenya's trusted local marketplace</p>
          </div>
          
          <p style="color: #242B32; font-size: 14px; line-height: 1.5;">Hi ${fullName},</p>
          <p style="color: #57534e; font-size: 14px; line-height: 1.5;">Thank you for joining UniPlug. Use this 6-digit code to verify your email and finish setting up your account:</p>
          
          <div style="background-color: #FAF8F5; border: 1px dashed #D97745; border-radius: 8px; padding: 16px; text-align: center; margin: 24px 0;">
            <span style="font-family: monospace; font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #D97745;">${code}</span>
          </div>
          
          <p style="color: #78716c; font-size: 12px; line-height: 1.5;">This code expires in 10 minutes. If you did not create an account on UniPlug, you can safely ignore this email.</p>
        </div>
      `,
    });

    if (error) {
      console.error('Resend API error:', error);
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    console.error('Resend delivery exception:', err);
    return { success: false, error: err.message || 'Email delivery failed' };
  }
}
