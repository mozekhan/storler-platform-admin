'use client';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import adminApi, { setAdminAccessToken } from './api';

interface Admin {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'PLATFORM_SUPER_ADMIN' | 'PLATFORM_ADMIN' | 'SUPER_ADMIN' | 'ADMIN';
  permissions: string[];
}

interface AdminAuthContextValue {
  admin: Admin | null;
  loading: boolean;
  login: (email: string, password: string, token?: string) => Promise<{ success: boolean; error?: string; requires2FA?: boolean }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  can: (permission: string) => boolean;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({
  admin: null,
  loading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
  refresh: async () => {},
  can: () => false,
});

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await adminApi.get('/admin/me');
      setAdmin(res.data.data.admin ?? res.data.data);
    } catch {
      setAdmin(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      if (typeof window !== 'undefined' && window.location.pathname === '/login') {
        setLoading(false);
        return;
      }
      await refresh();
      setLoading(false);
    })();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string, token?: string) => {
    try {
      const payload: Record<string, string> = { email, password };
      if (token) payload.token = token;
      const res = await adminApi.post('/admin/login', payload);
      const { admin: adminData, accessToken } = res.data.data;

      if (!accessToken || !adminData) {
        throw new Error('Invalid login response');
      }

      setAdminAccessToken(accessToken);
      setAdmin(adminData);
      return { success: true };
    } catch (err: any) {
      const code = err.response?.data?.error;
      const serverMsg = err.response?.data?.message;
      const safeError =
        typeof serverMsg === 'string' && serverMsg.trim()
          ? serverMsg
          : !err.response
          ? 'Unable to connect to the Storler server. Check your internet connection and try again.'
          : 'Invalid credentials or sign-in unavailable. Please try again.';
      return {
        success: false,
        requires2FA: code === '2FA_REQUIRED',
        error: safeError,
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminApi.post('/admin/logout');
    } catch {
      // Continue clearing local authentication state.
    }

    setAdminAccessToken(null);
    setAdmin(null);

    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }, []);

  const can = useCallback(
    (permission: string) => {
      if (!admin) return false;
      if (admin.role === 'PLATFORM_SUPER_ADMIN' || admin.role === 'SUPER_ADMIN') return true;
      return admin.permissions.includes(permission);
    },
    [admin],
  );

  return (
    <AdminAuthContext.Provider value={{ admin, loading, login, logout, refresh, can }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export const useAdminAuth = () => useContext(AdminAuthContext);
