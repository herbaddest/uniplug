import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Pages that need a signed-in user. Everything else is public.
const PROTECTED_PATHS = [/^\/sell(\/|$)/, /^\/messages(\/|$)/, /^\/listings\/[^/]+\/edit(\/|$)/, /^\/admin(\/|$)/, /^\/dashboard(\/|$)/];

/**
 * Runs on every request: validates the session with supabase.auth.getUser()
 * and writes refreshed auth cookies to both the request (so server components
 * and route handlers in this request see them) and the response (so the
 * browser stores them).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Do not put code between createServerClient and getUser(): getUser() is
  // what refreshes an expired access token using the refresh token.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = request.nextUrl;
  if (!user && PROTECTED_PATHS.some((re) => re.test(pathname))) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    url.search = `?returnUrl=${encodeURIComponent(pathname + search)}`;
    const redirect = NextResponse.redirect(url);
    // Carry over any cookie changes (e.g. cleared session) to the redirect.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}
