import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSafeReturnUrl } from '@/lib/auth/return-url';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const next = getSafeReturnUrl(searchParams.get('next'), '/');

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
    console.error('OAuth callback error:', error.message);
  }

  const loginUrl = new URL('/auth/login', origin);
  loginUrl.searchParams.set('returnUrl', next);
  loginUrl.searchParams.set('error', 'google');
  return NextResponse.redirect(loginUrl);
}
