import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { botFetch, COOKIE } from '../../../../lib/bot';

const ALLOWED = new Set(['me', 'services', 'countries', 'get', 'state', 'release', 'cekotp', 'admin/panels', 'admin/panel/add', 'admin/panel/remove']);

async function proxy(req, { params }, method) {
  const name = (params.path || []).join('/');
  if (!ALLOWED.has(name)) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const token = cookies().get(COOKIE)?.value;
  if (!token) return NextResponse.json({ error: 'Belum login' }, { status: 401 });

  const qs = new URL(req.url).search;
  const body = method === 'POST' ? await req.json().catch(() => ({})) : undefined;
  const r = await botFetch(`/web/${name}${qs}`, { method, body, token });
  const res = NextResponse.json(r.data, { status: r.status });
  if (r.status === 401) res.cookies.set(COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}

export const dynamic = 'force-dynamic';
export const GET = (req, ctx) => proxy(req, ctx, 'GET');
export const POST = (req, ctx) => proxy(req, ctx, 'POST');
