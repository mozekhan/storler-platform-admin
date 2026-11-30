import './globals.css';
import { AdminAuthProvider } from '@/lib/AdminAuthContext';

export const metadata = {
  title: 'Store Management — Platform Admin',
  description: 'SaaS platform administration',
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