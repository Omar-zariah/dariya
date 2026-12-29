import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

const ROLE_HOME: Record<string, string> = {
  admin:    '/admin/dashboard',
  agent:    '/agent/dashboard',
  provider: '/provider/dashboard',
  owner:    '/owner/dashboard',
};

const ROLE_PREFIXES: Array<{ prefix: string; role: string }> = [
  { prefix: '/owner',    role: 'owner' },
  { prefix: '/admin',    role: 'admin' },
  { prefix: '/agent',    role: 'agent' },
  { prefix: '/provider', role: 'provider' },
];

const PUBLIC = ['/', '/login', '/signup', '/forgot-password', '/reset-password', '/invite', '/auth'];

function isPublic(pathname: string) {
  return PUBLIC.some(p => pathname === p || pathname.startsWith(p + '/'));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let response = NextResponse.next({ request });

  // Invalidate any obsolete local dev cookie immediately
  if (request.cookies.has('dariya_dev_session')) {
    response.cookies.delete('dariya_dev_session');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !key || !/^https?:\/\//.test(url)) {
    if (!isPublic(pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set('error', 'Service indisponible');
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  let user = null;
  let supabase = null;

  try {
    supabase = createServerClient(url, key, {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(items: { name: string; value: string; options: CookieOptions }[]) {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          if (request.cookies.has('dariya_dev_session')) {
            response.cookies.delete('dariya_dev_session');
          }
          items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });

    const { data, error } = await supabase.auth.getUser();
    if (!error) user = data?.user ?? null;
  } catch {
    user = null;
  }

  // Unauthenticated visitors
  if (!user) {
    if (!isPublic(pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  // Authenticated user: resolve authoritative role & suspension state from DB
  let role = 'owner';
  let isSuspended = false;

  if (supabase) {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, is_suspended')
        .eq('id', user.id)
        .maybeSingle();
      if (profile?.role) role = profile.role;
      if (profile?.is_suspended) isSuspended = true;
    } catch {
      // Fail closed on protected routes if DB profile check fails?
      // Keep default owner, currentUser() on the page will still enforce DB check.
    }
  }

  if (isSuspended && !isPublic(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('error', 'Votre compte est suspendu.');
    return NextResponse.redirect(loginUrl);
  }

  const home = ROLE_HOME[role] ?? '/owner/dashboard';

  // Redirect legacy /app/* or auth entry routes to canonical role portal
  if (
    !isSuspended &&
    (pathname === '/login' || pathname === '/signup' || pathname === '/app' || pathname.startsWith('/app/'))
  ) {
    return NextResponse.redirect(new URL(home, request.url));
  }

  // Enforce strict role isolation
  for (const { prefix, role: required } of ROLE_PREFIXES) {
    if (pathname.startsWith(prefix) && role !== required) {
      return NextResponse.redirect(new URL(home, request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)'],
};
