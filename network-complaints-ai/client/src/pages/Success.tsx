import { Link, Navigate, useLocation } from 'react-router-dom';
import { CheckCircle2, Copy, Plus } from 'lucide-react';
import { useState } from 'react';

export default function Success() {
  const { state } = useLocation() as { state?: { referenceNumber?: string } };
  const [copied, setCopied] = useState(false);
  if (!state?.referenceNumber) return <Navigate to="/" replace />;
  const ref = state.referenceNumber;

  return (
    <section className="bg-grid">
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 py-16 text-center">
        <div className="relative mb-6">
          <span className="absolute inset-0 rounded-full bg-signal animate-pulse-ring" />
          <span className="relative grid size-20 place-items-center rounded-full bg-signal text-ink"><CheckCircle2 className="size-10" /></span>
        </div>
        <h1 className="text-3xl font-bold">تم إرسال بلاغك بنجاح</h1>
        <p className="mt-3 text-ink-soft">شكرًا لك. وصل بلاغك إلى فريق الشبكات وسيتم مراجعته في أقرب وقت.</p>
        <div className="card card-pad mt-8 w-full animate-rise">
          <p className="text-sm text-muted">الرقم المرجعي للبلاغ</p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <span className="ltr font-display text-3xl font-bold tracking-wider">{ref}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => navigator.clipboard?.writeText(ref).then(() => setCopied(true))}
            >
              <Copy className="size-4" /> {copied ? 'تم النسخ' : 'نسخ'}
            </button>
          </div>
          <p className="mt-3 text-xs text-muted">احتفظ بهذا الرقم للرجوع إليه عند التواصل مع فريق الشبكات.</p>
        </div>
        <Link to="/report/new" className="btn btn-primary mt-8"><Plus className="size-4" /> تقديم بلاغ آخر</Link>
      </div>
    </section>
  );
}
