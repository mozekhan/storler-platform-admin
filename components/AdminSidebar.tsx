'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Building2,
  CreditCard,
  BarChart3,
  Layers,
  FileText,
  DollarSign,
  Heart,
  ShieldCheck,
  Mail,
  Bell,
  LifeBuoy,
  ChevronLeft,
  Menu,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { StorlerLogo } from '@/components/StorlerLogo';

export const ADMIN_NAV = [
  { href: '/overview', label: 'Overview', icon: LayoutDashboard, permission: 'platform:stats' },
  { href: '/users', label: 'Users', icon: Users, permission: 'users:manage' },
  { href: '/businesses', label: 'Businesses', icon: Building2, permission: 'businesses:manage' },
  { href: '/plans', label: 'Plans', icon: Layers, permission: 'plans:manage' },
  { href: '/subscriptions', label: 'Subscriptions', icon: CreditCard, permission: 'subscriptions:manage' },
  { href: '/payments', label: 'Payments', icon: DollarSign, permission: 'payments:view' },
  { href: '/emails', label: 'Bulk Emails', icon: Mail, permission: 'users:manage' },
  { href: '/notifications', label: 'Notifications & Comms', icon: Bell, permission: 'notifications:manage' },
  { href: '/support', label: 'Support', icon: LifeBuoy, permission: 'support:manage' },
  { href: '/analytics', label: 'Analytics', icon: BarChart3, permission: 'platform:stats' },
  { href: '/audit', label: 'Audit Log', icon: FileText, permission: 'audit:view' },
  { href: '/health', label: 'System Health', icon: Heart, permission: 'platform:stats' },
  { href: '/admins', label: 'Admins', icon: ShieldCheck, permission: 'admins:manage' },
];

export function AdminSidebar({ can }: { can: (p: string) => boolean }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem('storler_admin_sidebar_collapsed') === 'true') {
        setCollapsed(true);
      }
    } catch {}
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('storler_admin_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const navContent = (isCompact: boolean) => (
    <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto min-h-0">
      {ADMIN_NAV.filter((n) => can(n.permission)).map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(item.href + '/');
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            title={isCompact ? item.label : undefined}
            aria-label={item.label}
            className={clsx(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isCompact && 'justify-center px-2',
              active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50',
            )}
          >
            <Icon size={18} className="shrink-0" />
            {!isCompact && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed bottom-4 right-4 z-40 rounded-full bg-indigo-600 p-3 text-white shadow-lg"
        aria-label="Open admin navigation"
      >
        <Menu size={20} />
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex flex-col w-64 h-full bg-white border-r border-slate-200 z-10">
            <div className="flex h-16 shrink-0 items-center justify-between px-4 border-b border-slate-200">
              <StorlerLogo variant="icon" size={32} showWordmark subtitle="PLATFORM ADMIN" theme="light" />
              <button type="button" onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-slate-100" aria-label="Close navigation">
                <X size={18} />
              </button>
            </div>
            {navContent(false)}
          </aside>
        </div>
      )}

      <aside
        className={clsx(
          'hidden md:flex flex-col border-r border-slate-200 bg-white transition-all duration-200 shrink-0 h-screen sticky top-0',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-3 border-b border-slate-200">
          {!collapsed ? (
            <div className="pl-1">
              <StorlerLogo variant="icon" size={32} showWordmark subtitle="ADMIN" theme="light" />
            </div>
          ) : (
            <StorlerLogo variant="icon" size={30} showWordmark={false} theme="light" className="mx-auto" />
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 ml-auto"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronLeft size={18} className={clsx('transition-transform duration-200', collapsed && 'rotate-180')} />
          </button>
        </div>
        {navContent(collapsed)}
      </aside>
    </>
  );
}
