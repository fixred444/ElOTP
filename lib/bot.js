// Dipanggil HANYA dari server (route handler). Kunci API tidak pernah dikirim ke browser.
export async function botFetch(path, { method = 'GET', body, token } = {}) {
  const base = (process.env.BOT_API_URL || '').replace(/\/+$/, '');
  const key = process.env.BOT_API_KEY || '';
  if (!base || !key) {
    return { status: 500, data: { error: 'BOT_API_URL / BOT_API_KEY belum diisi di Vercel.' } };
  }
  try {
    const res = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Web-Key': key,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    let data = {};
    try { data = await res.json(); } catch (_) {}
    return { status: res.status, data };
  } catch (e) {
    return { status: 502, data: { error: 'Bot tidak bisa dihubungi. Pastikan bot aktif & port terbuka.' } };
  }
}

export const COOKIE = 'otp_token';
export const cookieOpts = () => {
  const prod = process.env.NODE_ENV === 'production';
  return { httpOnly: true, secure: prod, sameSite: prod ? 'none' : 'lax', path: '/', maxAge: 7 * 24 * 3600 };
};
