import { NextResponse } from 'next/server';

export function middleware(req) {
  const { pathname } = req.nextUrl;
  const logged = !!req.cookies.get('otp_token')?.value;
  if (pathname.startsWith('/api/')) return NextResponse.next();
  if (!logged && pathname !== '/login') return NextResponse.redirect(new URL('/login', req.url));
  if (logged && pathname === '/login') return NextResponse.redirect(new URL('/', req.url));
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/|favicon.ico|.*\\..*).*)'] };
