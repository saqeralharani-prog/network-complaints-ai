import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LogIn } from 'lucide-react';
import { useAdmin } from './AdminContext';
import { Alert, Logo, SignalIcon, Spinner } from '../components/ui';
import type { ApiError } from '../lib/api';

export default function Login() {
  const { admin, login, ensureSession } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string; password: string }>();

  useEffect(() => ensureSession(), [ensureSession]);

  if (admin) return <Navigate to={location.state?.from ?? '/admin'} replace />;

  const onSubmit = async (v: { email: string; password: string }) => {
    setError(null);
    try {
      await login(v.email, v.password);
      navigate(location.state?.from ?? '/admin', { replace: true });
    } catch (e) {
      setError((e as ApiError).message);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="surface-ink relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="bg-grid-dark absolute inset-0" aria-hidden />
        <div className="relative"><Logo dark /></div>
        <div className="relative">
          <SignalIcon className="size-16 text-signal" />
          <h2 className="mt-6 text-4xl font-bold leading-snug">اعرف أين تتكرر المشكلات<br />قبل أن تتفاقم.</h2>
          <p className="mt-4 max-w-md text-paper/70">لوحة تحكم فريق الشبكات: البلاغات، التصنيفات، المواقع الأكثر تكرارًا، ومتابعة الحالة.</p>
        </div>
        <p className="relative text-sm text-paper/50">الدخول مخصص لمسؤولي الشبكات فقط</p>
      </div>
      <div className="flex flex-col justify-center px-6 py-12 sm:px-16">
        <div className="mx-auto w-full max-w-sm">
          <div className="lg:hidden"><Logo /></div>
          <h1 className="mt-8 text-3xl font-bold">تسجيل دخول المسؤول</h1>
          <p className="mt-2 text-ink-soft">أدخل بيانات حسابك الإداري للمتابعة.</p>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
            <div>
              <label className="label" htmlFor="email">البريد الإلكتروني</label>
              <input id="email" type="email" className="input ltr text-right" autoComplete="username" aria-invalid={!!errors.email}
                {...register('email', { required: 'البريد الإلكتروني مطلوب', pattern: { value: /^\S+@\S+\.\S+$/, message: 'البريد الإلكتروني غير صالح' } })} />
              {errors.email && <p className="field-error">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label" htmlFor="password">كلمة المرور</label>
              <input id="password" type="password" className="input ltr text-right" autoComplete="current-password" aria-invalid={!!errors.password}
                {...register('password', { required: 'كلمة المرور مطلوبة' })} />
              {errors.password && <p className="field-error">{errors.password.message}</p>}
            </div>
            {error && <Alert tone="error">{error}</Alert>}
            <button type="submit" className="btn btn-primary btn-lg w-full" disabled={isSubmitting}>
              {isSubmitting ? <Spinner className="size-5" /> : <LogIn className="size-5" />} دخول
            </button>
          </form>
          <Link to="/" className="mt-8 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"><ArrowRight className="size-4" /> العودة لصفحة الطلاب</Link>
        </div>
      </div>
    </div>
  );
}
