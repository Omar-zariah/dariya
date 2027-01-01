import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

const ROLE_HOME: Record<string, string> = {
  superadmin: '/superadmin/dashboard',
  admin:    '/admin/dashboard',
  agent:    '/agent/dashboard',
  provider: '/provider/dashboard',
  owner:    '/owner/dashboard',
};

const ROLE_PREFIXES: Array<{ prefix: string; role: string }> = [
  { prefix: '/superadmin', role: 'superadmin' },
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
  // Next middleware requires absolute redirects. Use the request's origin.
  // Forward refreshed session cookies even when no page is rendered.
  function localRedirect(path: string) {
    const redirect = NextResponse.redirect(new URL(path, request.url), {
      status: 307, headers: { 'Cache-Control': 'private, no-store' },
    });
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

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
      return localRedirect(loginUrl.pathname + loginUrl.search);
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
      return localRedirect(loginUrl.pathname + loginUrl.search);
    }
    return response;
  }

  // Authenticated user: resolve authoritative role & suspension state from DB
  let role: string | undefined;
  let isSuspended = false;

  if (supabase) {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, is_suspended')
        .eq('id', user.id)
        .maybeSingle();
      if (profile?.role && Object.hasOwn(ROLE_HOME, profile.role)) role = profile.role;
      if (profile?.is_suspended) isSuspended = true;
    } catch {
      // Leave the role unresolved. Protected routes fail closed below.
    }
  }

  if (!role || isSuspended) {
    if (isPublic(pathname)) return response;
    return localRedirect('/login?error=' + encodeURIComponent(isSuspended
      ? 'Votre compte est suspendu.' : 'Profil indisponible.'));
  }

  const home = ROLE_HOME[role] ?? '/owner/dashboard';

  // Redirect legacy /app/* or auth entry routes to canonical role portal
  if (
    !isSuspended &&
    (pathname === '/login' || pathname === '/signup' || pathname === '/app' || pathname.startsWith('/app/'))
  ) {
    return localRedirect(home);
  }

  // Enforce strict role isolation
  for (const { prefix, role: required } of ROLE_PREFIXES) {
    if (role === 'superadmin' && required === 'admin') continue;
    if (pathname.startsWith(prefix) && role !== required) {
      return localRedirect(home);
    }
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)'],
};
