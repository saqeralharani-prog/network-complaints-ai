import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { Admin } from '../lib/types';

interface Ctx {
  admin: Admin | null;
  /** true until the session has been checked at least once */
  loading: boolean;
  ensureSession: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminCtx = createContext<Ctx | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  const started = useRef(false);

  useEffect(() => {
    const onExpired = () => setAdmin(null);
    window.addEventListener('admin-unauthorized', onExpired);
    return () => window.removeEventListener('admin-unauthorized', onExpired);
  }, []);

  // Session is checked lazily — only when an admin page is opened
  const ensureSession = useCallback(() => {
    if (started.current) return;
    started.current = true;
    api<{ admin: Admin }>('/admin/auth/me')
      .then((r) => setAdmin(r.admin))
      .catch(() => setAdmin(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const r = await api<{ admin: Admin }>('/admin/auth/login', { method: 'POST', json: { email, password } });
    started.current = true;
    setAdmin(r.admin);
    setLoading(false);
  };
  const logout = async () => {
    await api('/admin/auth/logout', { method: 'POST' }).catch(() => {});
    setAdmin(null);
  };

  return <AdminCtx.Provider value={{ admin, loading, ensureSession, login, logout }}>{children}</AdminCtx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdmin() {
  const ctx = useContext(AdminCtx);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
