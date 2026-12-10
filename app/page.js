'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const api = async (path, body) => {
  const r = await fetch('/api/bot/' + path, body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { cache: 'no-store' });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { window.location.href = '/login'; throw new Error('login'); }
  if (!r.ok) throw new Error(d.error || 'Gagal');
  return d;
};
const toDate = (ts) => new Date(String(ts).replace(' ', 'T') + 'Z');
const SESSION_MS = 30 * 60 * 1000;

function copy(text, toast) {
  const done = () => toast('Tersalin ✓');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, fallback);
  else fallback();
  function fallback() {
    const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t);
    t.select(); try { document.execCommand('copy'); done(); } catch (_) {} t.remove();
  }
}

export default function Home() {
  const [tab, setTab] = useState('get');
  const [me, setMe] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [numbers, setNumbers] = useState([]);
  const [services, setServices] = useState([]);
  const [pick, setPick] = useState(null);          // { service } sedang memilih negara
  const [countries, setCountries] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [toastTxt, setToast] = useState('');
  const [now, setNow] = useState(Date.now());
  const seen = useRef(new Set());
  const first = useRef(true);

  const toast = useCallback((t) => { setToast(t); setTimeout(() => setToast(''), 1600); }, []);

  const apply = useCallback((st) => {
    const nums = st.numbers || [];
    for (const n of nums) for (const o of n.otps) {
      if (!seen.current.has(o.id)) {
        seen.current.add(o.id);
        if (!first.current) { try { navigator.vibrate?.(200); } catch (_) {} toast(`OTP masuk: ${o.code}`); }
      }
    }
    first.current = false;
    setNumbers(nums);
  }, [toast]);

  const refresh = useCallback(async () => { try { apply(await api('state')); } catch (_) {} }, [apply]);

  useEffect(() => {
    try { const tg = window.Telegram?.WebApp; tg?.ready?.(); tg?.expand?.(); } catch (_) {}
    api('me').then((d) => { setMe(d.username); setIsAdmin(!!d.isAdmin); }).catch(() => {});
    refresh();
    const p = setInterval(() => { if (!document.hidden) refresh(); }, 3000);
    const c = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(p); clearInterval(c); };
  }, [refresh]);

  // grup per layanan
  const groups = useMemo(() => {
    const g = new Map();
    for (const n of numbers) {
      if (!g.has(n.service)) g.set(n.service, []);
      g.get(n.service).push(n);
    }
    return [...g.entries()].map(([service, list]) => {
      const act = list.find((x) => x.active) || list[0];
      return { service, list, iso: act.country_iso, country: act.country_name, flag: act.flag, hasActive: list.some((x) => x.active) };
    });
  }, [numbers]);

  async function openServices() {
    setMsg('');
    try { setServices((await api('services')).services); setPick({ service: null }); } catch (e) { setMsg(e.message); }
  }
  async function openCountries(service) {
    setMsg(''); setQ('');
    try { setCountries((await api('countries?service=' + encodeURIComponent(service))).countries); setPick({ service }); } catch (e) { setMsg(e.message); }
  }
  async function getNums(service, iso) {
    setBusy(true); setMsg('');
    try { apply(await api('get', { service, country_iso: iso })); setPick(null); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }

  const showPicker = pick || groups.length === 0;

  return (
    <div className="app">
      <header className="top">
        <div><b>📲 OTP Center</b><div className="muted small">@{me || '…'}</div></div>
        <button className="btn ghost sm" onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; }}>Keluar</button>
      </header>

      <main className="content">
        {tab === 'get' && (
          <>
            {msg && <div className="err">{msg}</div>}
            {showPicker ? (
              <Picker
                pick={pick} services={services} countries={countries} q={q} setQ={setQ} busy={busy}
                onStart={openServices} onService={openCountries} onCountry={(iso) => getNums(pick.service, iso)}
                onBack={() => (pick?.service ? openServices() : setPick(null))}
                canCancel={groups.length > 0}
              />
            ) : (
              <>
                {groups.map((g) => (
                  <Group key={g.service} g={g} now={now} busy={busy} toast={toast}
                    onChange={() => getNums(g.service, g.iso)}
                    onCountry={() => openCountries(g.service)} />
                ))}
                <button className="btn primary wide" onClick={openServices}>＋ Layanan lain</button>
              </>
            )}
          </>
        )}
        {tab === 'cek' && <CekOtp toast={toast} />}
        {tab === 'panel' && isAdmin && <AdminPanels toast={toast} />}
      </main>

      <nav className="tabs">
        <button className={tab === 'get' ? 'on' : ''} onClick={() => setTab('get')}>📱<span>Get Number</span></button>
        <button className={tab === 'cek' ? 'on' : ''} onClick={() => setTab('cek')}>🔎<span>Cek OTP</span></button>
        {isAdmin && <button className={tab === 'panel' ? 'on' : ''} onClick={() => setTab('panel')}>⚙️<span>Panel</span></button>}
      </nav>
      {toastTxt && <div className="toast">{toastTxt}</div>}
    </div>
  );
}

function Picker({ pick, services, countries, q, setQ, busy, onStart, onService, onCountry, onBack, canCancel }) {
  useEffect(() => { if (!pick) onStart(); /* eslint-disable-next-line */ }, []);
  if (!pick) return <div className="card muted center">Memuat…</div>;
  if (!pick.service) {
    return (
      <>
        <h2>Pilih layanan</h2>
        {!services.length && <div className="card muted center">Stok kosong.</div>}
        <div className="grid">
          {services.map((s) => (
            <button key={s.service} className="card tile" onClick={() => onService(s.service)}>
              <b>{s.service}</b><span className="muted small">{s.count} nomor</span>
            </button>
          ))}
        </div>
        {canCancel && <button className="btn ghost wide" onClick={onBack}>Batal</button>}
      </>
    );
  }
  const list = countries.filter((c) => c.country_name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="row"><button className="btn ghost sm" onClick={onBack}>←</button><h2>{pick.service} — pilih negara</h2></div>
      <input placeholder="🔎 Cari negara" value={q} onChange={(e) => setQ(e.target.value)} />
      {!list.length && <div className="card muted center">Tidak ada negara.</div>}
      <div className="list">
        {list.map((c) => (
          <button key={c.country_iso} disabled={busy} className="card item" onClick={() => onCountry(c.country_iso)}>
            <span>{c.flag} {c.country_name}</span><span className="pill">{c.count}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function Group({ g, now, busy, toast, onChange, onCountry }) {
  const act = g.list.filter((x) => x.active);
  const allText = act.map((x) => '+' + x.number).join('\n');
  return (
    <section className="card group">
      <div className="ghead">
        <div><b>{g.service}</b> <span className="muted">{g.flag} {g.country}</span></div>
        {act.length > 0 && <button className="btn ghost sm" onClick={() => copy(allText, toast)}>📋 Salin semua</button>}
      </div>
      {g.list.map((n) => <NumRow key={n.number} n={n} now={now} toast={toast} />)}
      <div className="actions">
        <button className="btn danger" disabled={busy} onClick={onChange}>{busy ? '…' : '🔄 Change Number'}</button>
        <button className="btn primary" disabled={busy} onClick={onCountry}>🌍 Change Country</button>
      </div>
    </section>
  );
}

function NumRow({ n, now, toast }) {
  const left = Math.max(0, SESSION_MS - (now - toDate(n.assigned_at).getTime()));
  const mm = String(Math.floor(left / 60000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
  const last = n.otps[n.otps.length - 1];
  return (
    <div className={'num ' + (last ? 'got' : '')}>
      <button className="numbtn" onClick={() => copy('+' + n.number, toast)}>+{n.number}</button>
      {n.active && !last && <span className="wait">⏳ Menunggu OTP · {mm}:{ss}</span>}
      {!n.active && !last && <span className="muted small">sesi berakhir</span>}
      {n.otps.slice().reverse().map((o) => (
        <div key={o.id} className="otp">
          <button className="code" onClick={() => copy(o.code, toast)}>{o.code}</button>
          <div className="small muted msgtxt">{o.message}</div>
        </div>
      ))}
    </div>
  );
}

function CekOtp({ toast }) {
  const [num, setNum] = useState('');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try { setRes(await api('cekotp', { number: num })); } catch (x) { setErr(x.message); }
    setBusy(false);
  }
  return (
    <>
      <h2>Cek OTP</h2>
      <p className="muted small">Cari OTP terakhir (5 menit terakhir) untuk sebuah nomor.</p>
      <form onSubmit={go} className="col">
        <input inputMode="numeric" placeholder="Contoh: 628123456789" value={num} onChange={(e) => setNum(e.target.value)} required />
        <button className="btn primary wide" disabled={busy}>{busy ? 'Mencari…' : '🔎 Cari OTP'}</button>
      </form>
      {err && <div className="err">{err}</div>}
      {res && (res.otps.length === 0
        ? <div className="card muted center">Tidak ada OTP untuk <b>{res.number}</b> dalam 5 menit terakhir.</div>
        : <div className="card">
            <div className="muted small">{res.otps.length} OTP untuk <b>{res.number}</b></div>
            {res.otps.map((o, i) => (
              <div key={i} className="otp">
                {o.code !== 'N/A' && <button className="code" onClick={() => copy(o.code, toast)}>{o.code}</button>}
                <div className="small muted msgtxt">{o.time} WIB · {o.message}</div>
              </div>
            ))}
          </div>)}
    </>
  );
}

const FIELDS = {
  user_pass: [['user', 'Username'], ['pass', 'Password']],
  email_pass: [['email', 'Email'], ['pass', 'Password']],
  api_key: [['apiKey', 'API Key']],
};

function AdminPanels({ toast }) {
  const [panels, setPanels] = useState([]);
  const [open, setOpen] = useState(null);   // key panel yang form-nya terbuka
  const [form, setForm] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setPanels((await api('admin/panels')).panels); } catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function add(p) {
    setBusy(true); setErr('');
    try {
      const d = await api('admin/panel/add', { panel: p.key, ...form });
      setPanels(d.panels); setOpen(null); setForm({}); toast('Akun ditambahkan ✓');
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  async function del(p, idx) {
    if (!confirm(`Hapus akun ${p.key}?`)) return;
    try { setPanels((await api('admin/panel/remove', { panel: p.key, idx })).panels); toast('Dihapus'); }
    catch (e) { setErr(e.message); }
  }

  return (
    <>
      <h2>Akun Panel SMS</h2>
      <p className="muted small">Tambah akun ke panel nokos. Langsung aktif tanpa restart bot.</p>
      {err && <div className="err">{err}</div>}
      {panels.map((p) => (
        <section key={p.key} className="card group">
          <div className="ghead">
            <div><b>{p.key.toUpperCase()}</b> <span className="muted small">{p.url}</span></div>
            <button className="btn ghost sm" onClick={() => { setOpen(open === p.key ? null : p.key); setForm({}); setErr(''); }}>
              {open === p.key ? 'Tutup' : '＋ Tambah'}
            </button>
          </div>
          <div className="num"><span className="small">{p.primary ? '🟢' : '🔴'} <b>Akun 1</b> (utama): {p.primary ? <code>{p.primary}</code> : <i className="muted">belum diisi</i>}</span></div>
          {p.extras.map((a) => (
            <div key={a.idx} className="num row spread">
              <span className="small">🟢 <b>Akun {a.idx + 2}</b>: <code>{a.label}</code></span>
              <button className="btn danger sm" onClick={() => del(p, a.idx)}>Hapus</button>
            </div>
          ))}
          {open === p.key && (
            <div className="col">
              <div className="muted small">{p.primary ? `Menambah Akun ${p.extras.length + 2}` : 'Mengisi Akun 1 (utama)'}</div>
              {FIELDS[p.authType].map(([k, label]) => (
                <input key={k} placeholder={label} type={k === 'pass' ? 'password' : 'text'} autoCapitalize="none"
                  value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              ))}
              <button className="btn primary wide" disabled={busy} onClick={() => add(p)}>{busy ? 'Menyimpan…' : 'Simpan akun'}</button>
            </div>
          )}
        </section>
      ))}
    </>
  );
}
