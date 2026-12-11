/**
 * Email verification configuration for UniPlug.
 *
 * TEMPORARY BETA SETTING: Email OTP verification is disabled because
 * the Resend sender domain is not yet configured for unrestricted
 * public email delivery on the Vercel subdomain.
 *
 * To RE-ENABLE email verification when you have a verified domain:
 *   1. Set NEXT_PUBLIC_EMAIL_VERIFICATION_ENABLED=true in Vercel env vars
 *   2. Verify your sending domain in Resend (or configure Supabase SMTP)
 *   3. Redeploy
 *
 * This is NOT a permanent removal of account security.
 * Registration rate limits, password validation, RLS, and session
 * authentication remain fully enforced at all times.
 */
export const EMAIL_VERIFICATION_ENABLED =
  process.env.NEXT_PUBLIC_EMAIL_VERIFICATION_ENABLED === 'true';

// Registration rate limit: max 3 registrations per IP per hour
export const REGISTRATION_RATE_LIMIT_MAX = 3;
export const REGISTRATION_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
