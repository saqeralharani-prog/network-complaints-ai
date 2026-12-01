import { Link } from 'react-router-dom';
import { Logo } from '../components/ui';

export default function NotFound() {
  return (
    <div className="bg-grid flex min-h-screen flex-col items-center justify-center gap-6 px-5 text-center">
      <Logo />
      <p className="font-display text-7xl font-bold text-ink">404</p>
      <p className="text-ink-soft">الصفحة غير موجودة أو تم نقلها.</p>
      <Link to="/" className="btn btn-primary">العودة للرئيسية</Link>
    </div>
  );
}
