'use client';
import { useState } from 'react';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const r = await fetch(`/api/auth/${mode}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || 'Gagal'); setBusy(false); return; }
      window.location.href = '/';
    } catch (_) { setErr('Koneksi bermasalah'); setBusy(false); }
  }

  return (
    <main className="authwrap">
      <form className="card auth" onSubmit={submit}>
        <div className="logo">📲</div>
        <h1>OTP Center</h1>
        <p className="muted">{mode === 'login' ? 'Masuk ke akunmu' : 'Buat akun baru'}</p>
        <input placeholder="Username" autoCapitalize="none" autoComplete="username" value={username} onChange={(e) => setU(e.target.value)} required />
        <input placeholder="Password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setP(e.target.value)} required />
        {err && <div className="err">{err}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar'}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
          {mode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
        </button>
      </form>
    </main>
  );
}
