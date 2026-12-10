import Script from 'next/script';
import './globals.css';

export const metadata = { title: 'OTP Center', description: 'Get number & OTP otomatis' };
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1, themeColor: '#0b0f14' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" />
        {children}
      </body>
    </html>
  );
}
