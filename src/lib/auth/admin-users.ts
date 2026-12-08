// Server-only: used by API routes with the service-role client.
import type { SupabaseClient, User } from '@supabase/supabase-js';

/** Minimum seconds between two code emails to the same address. */
export const CODE_COOLDOWN_SECONDS = 60;

export type CodeKind = 'signup' | 'recovery';

/**
 * Finds the Supabase Auth user for an email using the Auth admin API's
 * search (GET /auth/v1/admin/users?filter=), then an exact match on the
 * result. Does not depend on any database table. Server-only: service role.
 */
export async function findAuthUserByEmail(_admin: SupabaseClient, email: string): Promise<User | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase admin credentials are not configured.');

  const res = await fetch(
    `${url}/auth/v1/admin/users?filter=${encodeURIComponent(email)}&page=1&per_page=50`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' }
  );
  if (!res.ok) throw new Error(`User lookup failed (${res.status}).`);
  const body = (await res.json()) as { users?: User[] };
  return body.users?.find((u) => u.email?.toLowerCase() === email) ?? null;
}

function sentAtKey(kind: CodeKind) {
  return `${kind}_code_sent_at`;
}

/** When we last emailed this user a code of this kind (null if never). */
export function lastCodeSentAt(user: User | null, kind: CodeKind): number | null {
  const v = user?.app_metadata?.[sentAtKey(kind)];
  return typeof v === 'string' ? Date.parse(v) : null;
}

/** Seconds the user must wait before another code can be sent (0 = now). */
export function secondsUntilResend(user: User | null, kind: CodeKind): number {
  const last = lastCodeSentAt(user, kind);
  if (!last) return 0;
  const left = Math.ceil((last + CODE_COOLDOWN_SECONDS * 1000 - Date.now()) / 1000);
  return left > 0 ? left : 0;
}

/** Records a successful send (app_metadata is writable only with the service role). */
export async function markCodeSent(admin: SupabaseClient, userId: string, kind: CodeKind, extra: { password?: string } = {}) {
  await admin.auth.admin.updateUserById(userId, {
    ...extra,
    app_metadata: { [sentAtKey(kind)]: new Date().toISOString() },
  });
}

export function normalizeEmail(value: unknown) {
  return String(value ?? '').trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
