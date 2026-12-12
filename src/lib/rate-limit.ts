import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

export function getClientIp(request: Request) {
  return (
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

export async function consumeRateLimit(
  admin: SupabaseClient,
  scope: string,
  identifier: string,
  maxHits: number,
  windowSeconds: number,
) {
  const bucketKey = createHash('sha256').update(`${scope}:${identifier}`).digest('hex');
  const { data, error } = await admin.rpc('consume_rate_limit', {
    bucket_key: bucketKey,
    max_hits: maxHits,
    window_seconds: windowSeconds,
  });
  if (error) throw new Error('Could not check the rate limit.');
  return data === true;
}
