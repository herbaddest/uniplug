import { createHash } from 'node:crypto';
import type { SupabaseClient, User } from '@supabase/supabase-js';

export const CODE_COOLDOWN_SECONDS = 60;

export async function reserveCodeRequest(admin: SupabaseClient, email: string, kind: 'signup' | 'recovery') {
  const requestKey = createHash('sha256').update(`${kind}:${email}`).digest('hex');
  const { data, error } = await admin.rpc('reserve_auth_email_request', { request_key: requestKey });
  if (error) throw new Error('Could not reserve an email request.');
  return data === true;
}

export async function findAuthUserByEmail(email: string): Promise<User | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase admin credentials are not configured.');

  const res = await fetch(
    `${url}/auth/v1/admin/users?filter=${encodeURIComponent(email)}&page=1&per_page=50`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`User lookup failed (${res.status}).`);
  const body = (await res.json()) as { users?: User[] };
  return body.users?.find((user) => user.email?.toLowerCase() === email) ?? null;
}

export function normalizeEmail(value: unknown) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function isValidEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
