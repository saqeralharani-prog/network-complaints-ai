import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ExternalLink, FileText, LayoutDashboard, LogOut, Menu, Settings, X } from 'lucide-react';
import { useAdmin } from './AdminContext';
import { Logo, Spinner } from '../components/ui';

const NAV = [
  { to: '/admin', label: 'لوحة التحكم', icon: LayoutDashboard, end: true },
  { to: '/admin/reports', label: 'البلاغات', icon: FileText, end: false },
  { to: '/admin/settings', label: 'الإعدادات', icon: Settings, end: false },
];

export default function AdminLayout() {
  const { admin, loading, logout, ensureSession } = useAdmin();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => ensureSession(), [ensureSession]);
  useEffect(() => setOpen(false), [location.pathname]);

  if (loading) return <div className="grid min-h-screen place-items-center"><Spinner className="size-8 text-primary" /></div>;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;

  const sidebar = (
    <div className="surface-ink flex h-full flex-col p-4">
      <div className="flex items-center justify-between px-2 py-3">
        <Link to="/admin"><Logo dark /></Link>
        <button className="text-paper/70 lg:hidden" onClick={() => setOpen(false)} aria-label="إغلاق القائمة"><X className="size-6" /></button>
      </div>
      <nav className="mt-6 flex flex-col gap-1">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <n.icon className="size-5" /> {n.label}
          </NavLink>
        ))}
        <a href="/" target="_blank" rel="noreferrer" className="nav-link"><ExternalLink className="size-5" /> صفحة الطلاب</a>
      </nav>
      <div className="mt-auto rounded-2xl bg-paper/[0.06] p-3">
        <p className="truncate text-sm font-semibold text-paper">{admin.name}</p>
        <p className="ltr truncate text-right text-xs text-paper/55">{admin.email}</p>
        <button onClick={logout} className="btn btn-ghost-dark btn-sm mt-3 w-full"><LogOut className="size-4" /> تسجيل الخروج</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-72">{sidebar}</div>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="فتح القائمة"><Menu className="size-6" /></button>
          <Logo compact />
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8"><Outlet /></main>
      </div>
    </div>
  );
}
