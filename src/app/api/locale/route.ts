import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get('lang');
  const next = req.nextUrl.searchParams.get('next') || '/';
  const path = /^\/(?![\/\\])/.test(next) && !/[\u0000-\u001f\u007f]/.test(next) ? next : '/';
  const res = new NextResponse(null, {
    status: 303,
    headers: { Location: encodeURI(path).replace(/%25([\da-f]{2})/gi, '%$1'), 'Cache-Control': 'private, no-store' },
  });
  if (lang === 'fr' || lang === 'en' || lang === 'ar') {
    res.cookies.set('dariya_language', lang, {
      path: '/', sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production', maxAge: 31536000,
    });
  }
  return res;
}
