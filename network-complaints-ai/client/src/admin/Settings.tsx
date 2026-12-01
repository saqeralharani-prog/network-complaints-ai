import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { KeyRound } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAdmin } from './AdminContext';
import { Alert, Spinner } from '../components/ui';

interface Values { currentPassword: string; newPassword: string; confirm: string }

export default function Settings() {
  const { admin } = useAdmin();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<Values>();

  const onSubmit = async (v: Values) => {
    setResult(null);
    try {
      await api('/admin/auth/change-password', { method: 'POST', json: { currentPassword: v.currentPassword, newPassword: v.newPassword } });
      reset();
      setResult({ ok: true, message: 'تم تغيير كلمة المرور بنجاح.' });
    } catch (e) {
      setResult({ ok: false, message: (e as ApiError).message });
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="kicker">الحساب</p>
        <h1 className="mt-1 text-3xl font-bold">الإعدادات</h1>
      </div>
      <div className="card card-pad">
        <p className="text-sm text-muted">الحساب الحالي</p>
        <p className="mt-1 font-semibold">{admin?.name}</p>
        <p className="ltr text-right text-sm text-ink-soft">{admin?.email}</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="card card-pad space-y-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><KeyRound className="size-5 text-primary" /> تغيير كلمة المرور</h2>
        <div>
          <label className="label" htmlFor="cur">كلمة المرور الحالية</label>
          <input id="cur" type="password" className="input" autoComplete="current-password" aria-invalid={!!errors.currentPassword} {...register('currentPassword', { required: 'مطلوب' })} />
          {errors.currentPassword && <p className="field-error">{errors.currentPassword.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="new">كلمة المرور الجديدة</label>
          <input id="new" type="password" className="input" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...register('newPassword', { required: 'مطلوب', minLength: { value: 8, message: '8 أحرف على الأقل' } })} />
          {errors.newPassword && <p className="field-error">{errors.newPassword.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="confirm">تأكيد كلمة المرور الجديدة</label>
          <input id="confirm" type="password" className="input" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register('confirm', { validate: (v) => v === watch('newPassword') || 'كلمتا المرور غير متطابقتين' })} />
          {errors.confirm && <p className="field-error">{errors.confirm.message}</p>}
        </div>
        {result && <Alert tone={result.ok ? 'success' : 'error'}>{result.message}</Alert>}
        <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting && <Spinner />} حفظ</button>
      </form>
    </div>
  );
}
