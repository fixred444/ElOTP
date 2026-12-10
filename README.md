# OTP Center — Website / Mini App

Frontend Next.js (Vercel). Data nomor & OTP tetap ada di **bot** (Pterodactyl); website hanya
memanggil Web API bot lewat server Vercel (kunci rahasia tidak pernah sampai ke browser).
Tiap akun web punya nomor & OTP sendiri — tidak tercampur.

## 1. Atur bot
Di `config.js` bot isi:
```js
const WEB_API_KEY = 'isi-kata-sandi-rahasia-panjang';
```
Untuk jadi admin: daftar akun di website, lalu tulis username-nya di `config.js` bot:
```js
const WEB_ADMINS = ['usernamemu'];
```
Admin mendapat tab **⚙️ Panel** untuk menambah/menghapus akun panel SMS (tanpa environment, tanpa restart).

Bot otomatis membuka Web API di port server panel (`SERVER_PORT`). Pastikan port itu
**bisa diakses dari internet** (alokasi IP:port publik di panel). Cek di browser:
`http://IP:PORT/web/health` → harus tampil `{"ok":true}`.

## 2. Deploy ke Vercel
1. Upload folder ini ke GitHub, lalu *Import Project* di Vercel.
2. Environment Variables:
   - `BOT_API_URL` = `http://IP:PORT` (alamat bot, tanpa garis miring di akhir)
   - `BOT_API_KEY` = sama persis dengan `WEB_API_KEY` di config bot
3. Deploy. Buka website → Daftar akun → Get Number.

## Mini App Telegram
Di @BotFather: `/newapp` (atau Menu Button → Web App) lalu isi URL Vercel-mu.
Halaman otomatis memanggil `Telegram.WebApp.ready()/expand()`.

## Catatan
- Tutup pendaftaran: `WEB_ALLOW_REGISTER = false` di config bot.
- Nomor sesi 30 menit, sama seperti di bot.
- Fitur Cek OTP sama seperti bot (OTP 5 menit terakhir untuk nomor mana pun).
