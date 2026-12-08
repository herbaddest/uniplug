import { createBrowserClient } from '@supabase/ssr';

export function getSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || url.includes('placeholder') || url.includes('your-project')) {
    throw new Error(
      'Missing or invalid NEXT_PUBLIC_SUPABASE_URL. Please set your Supabase project URL in environment variables.'
    );
  }
  return url;
}

export function getSupabaseAnonKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key || key.includes('placeholder') || key.length < 20) {
    throw new Error(
      'Missing or invalid NEXT_PUBLIC_SUPABASE_ANON_KEY. Please set your Supabase publishable/anon key in environment variables.'
    );
  }
  return key;
}

/**
 * Browser Supabase client. The session lives in cookies (not localStorage) so
 * the middleware, server components and API routes all see the same session.
 * createBrowserClient returns a singleton in the browser.
 */
export function createClient() {
  return createBrowserClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  });
}
