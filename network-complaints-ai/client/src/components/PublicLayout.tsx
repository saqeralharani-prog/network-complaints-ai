import { Link, NavLink, Outlet } from 'react-router-dom';
import { Logo } from './ui';

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link to="/" aria-label="الصفحة الرئيسية"><Logo /></Link>
          <nav className="flex items-center gap-2">
            <NavLink to="/admin" className="btn btn-ghost btn-sm hidden sm:inline-flex">دخول المسؤول</NavLink>
            <Link to="/report/new" className="btn btn-primary btn-sm">تقديم بلاغ</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-sm text-muted sm:flex-row">
          <Logo compact />
          <p>نظام تحليل الشكاوى والمقترحات بالذكاء الاصطناعي لخدمات الشبكات</p>
          <p>© {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  );
}
