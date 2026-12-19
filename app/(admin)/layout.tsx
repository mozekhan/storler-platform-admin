'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAdminAuth } from '@/lib/AdminAuthContext';
import { AdminSidebar, ADMIN_NAV } from '@/components/AdminSidebar';
import { ToastProvider } from '@/components/Toast';
import { AppDialogHost } from '@/components/AppDialogHost';
import { LogOut, ShieldAlert } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { admin, loading, logout, can } = useAdminAuth();

  useEffect(() => {
    if (!loading && !admin) router.replace('/login');
  }, [loading, admin, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }
  if (!admin) return null;

  const matchedNav = ADMIN_NAV.find(
    (item) => pathname === item.href || pathname.startsWith(item.href + '/'),
  );
  const authorized = !matchedNav || can(matchedNav.permission);

  return (
    <ToastProvider>
      <AppDialogHost />
      <div className="flex min-h-screen bg-slate-50">
        <AdminSidebar can={can} />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
            <div className="text-sm text-slate-500">
              Platform Admin &middot; <span className="font-medium text-slate-700">{admin.role}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-sm text-right">
                <div className="font-medium text-slate-900">{admin.firstName} {admin.lastName}</div>
                <div className="text-xs text-slate-500">{admin.email}</div>
              </div>
              <button
                onClick={() => logout()}
                className="btn-ghost text-red-600"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          </header>
          <main className="flex-1 p-6">
            {authorized ? (
              children
            ) : (
              <div className="card p-12 text-center max-w-md mx-auto mt-12">
                <ShieldAlert size={40} className="mx-auto text-red-500 mb-3" />
                <h2 className="text-lg font-semibold text-slate-900">Access Denied</h2>
                <p className="text-sm text-slate-500 mt-1">
                  You do not have the required permission ({matchedNav?.permission}) to view this page.
                </p>
              </div>
            )}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
