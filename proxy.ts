import { NextResponse, type NextRequest } from 'next/server';

// Only our own scripts run, and nothing on the page may talk to another website.
export function proxy(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}'${dev}; style-src 'self' 'unsafe-inline'; img-src 'self'; media-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
  const headers = new Headers(req.headers);
  headers.set('content-security-policy', csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set('content-security-policy', csp);
  res.headers.set('cache-control', 'no-store');
  return res;
}
export const config = { matcher: '/((?!_next/static|people/|doors/|disguise.js).*)' };
