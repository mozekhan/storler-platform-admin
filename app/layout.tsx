import './globals.css';
import { AdminAuthProvider } from '@/lib/AdminAuthContext';

export const metadata = {
  title: 'Storler — Platform Admin',
  description: 'Storler SaaS platform administration',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/storler-brand-assets/png/favicon.ico' },
      { url: '/storler-brand-assets/png/storler-icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/storler-brand-assets/png/storler-icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/storler-brand-assets/png/storler-icon-180.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/storler-brand-assets/png/favicon.ico',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </body>
    </html>
  );
}