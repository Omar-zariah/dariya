import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const destination = request.nextUrl.searchParams.get('next') === '/reset-password'
    ? '/reset-password' : '/app';
  const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
  if (code) {
    const db = await supabaseServer();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return new NextResponse(null, { status: 303, headers: { ...headers, Location: destination } });
  }
  return new NextResponse(null, {
    status: 303,
    headers: { ...headers, Location: '/login?error=Invalid%20or%20expired%20verification%20link' },
  });
}
