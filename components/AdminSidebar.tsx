'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Building2, CreditCard, BarChart3, Layers, FileText,
  DollarSign, Heart, ShieldCheck,
} from 'lucide-react';
import { clsx } from 'clsx';

export const ADMIN_NAV = [
  { href: '/overview', label: 'Overview', icon: LayoutDashboard, permission: 'platform:stats' },
  { href: '/users', label: 'Users', icon: Users, permission: 'users:manage' },
  { href: '/businesses', label: 'Businesses', icon: Building2, permission: 'businesses:manage' },
  { href: '/plans', label: 'Plans', icon: Layers, permission: 'plans:manage' },
  { href: '/subscriptions', label: 'Subscriptions', icon: CreditCard, permission: 'subscriptions:manage' },
  { href: '/payments', label: 'Payments', icon: DollarSign, permission: 'payments:view' },
  { href: '/analytics', label: 'Analytics', icon: BarChart3, permission: 'platform:stats' },
  { href: '/audit', label: 'Audit Log', icon: FileText, permission: 'audit:view' },
  { href: '/health', label: 'System Health', icon: Heart, permission: 'platform:stats' },
  { href: '/admins', label: 'Admins', icon: ShieldCheck, permission: 'admins:manage' },
];

export function AdminSidebar({ can }: { can: (p: string) => boolean }) {
  const pathname = usePathname();
  return (
    <aside className="flex flex-col border-r border-slate-200 bg-white w-60 shrink-0">
      <div className="flex h-16 items-center px-6 border-b border-slate-200">
        <span className="text-lg font-bold text-indigo-600">Storler Admin</span>
      </div>
      <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
        {ADMIN_NAV.filter((n) => can(n.permission)).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium',
                active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50',
              )}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
