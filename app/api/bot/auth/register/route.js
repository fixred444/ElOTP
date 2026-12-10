import { NextResponse } from 'next/server';
import { botFetch, COOKIE, cookieOpts } from '../../../../lib/bot';

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const r = await botFetch('/web/register', { method: 'POST', body: { username: b.username, password: b.password } });
  if (r.status !== 200 || !r.data.token) {
    return NextResponse.json({ error: r.data.error || 'Gagal' }, { status: r.status === 200 ? 500 : r.status });
  }
  const res = NextResponse.json({ ok: true, username: r.data.username });
  res.cookies.set(COOKIE, r.data.token, cookieOpts());
  return res;
}
