import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import type { ImpactLevel, ReportStatus } from '../lib/types';
import { IMPACT_BADGE, IMPACT_LABEL, STATUS_BADGE, STATUS_LABEL } from '../lib/labels';

export function Logo({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`grid size-10 place-items-center rounded-xl ${dark ? 'bg-signal' : 'bg-ink'}`}>
        <SignalIcon className={`size-6 ${dark ? 'text-ink' : 'text-signal'}`} />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className={`block font-display text-[0.95rem] font-semibold ${dark ? 'text-paper' : 'text-ink'}`}>بلاغات الشبكة</span>
          <span className={`block text-[0.7rem] ${dark ? 'text-paper/60' : 'text-muted'}`}>تحليل ذكي للشكاوى والمقترحات</span>
        </span>
      )}
    </span>
  );
}

export function SignalIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M3.5 10.5a12 12 0 0 1 17 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M7 14a7 7 0 0 1 10 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="18" r="1.9" fill="currentColor" />
    </svg>
  );
}

export function StatusBadge({ status }: { status: ReportStatus }) {
  return <span className={`badge ${STATUS_BADGE[status]}`}><span className="size-1.5 rounded-full bg-current" />{STATUS_LABEL[status]}</span>;
}

export function ImpactBadge({ level }: { level: ImpactLevel | null }) {
  if (!level) return <span className="text-muted">—</span>;
  return <span className={`badge ${IMPACT_BADGE[level]}`}>{IMPACT_LABEL[level]}</span>;
}

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden />;
}

const ALERT_STYLE = {
  info: { cls: 'bg-info-soft text-info border-info/20', Icon: Info },
  warn: { cls: 'bg-warn-soft text-[oklch(0.45_0.11_60)] border-warn/40', Icon: AlertTriangle },
  error: { cls: 'bg-danger-soft text-danger border-danger/20', Icon: XCircle },
  success: { cls: 'bg-ok-soft text-[oklch(0.42_0.11_155)] border-ok/25', Icon: CheckCircle2 },
};

export function Alert({ tone = 'info', title, children }: { tone?: keyof typeof ALERT_STYLE; title?: string; children?: ReactNode }) {
  const { cls, Icon } = ALERT_STYLE[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-2xl border p-4 text-sm ${cls}`}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="leading-relaxed opacity-90">{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-paper-2 text-ink-soft">{icon}</div>
      <p className="font-display text-lg font-semibold">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted">{text}</p>}
      {action}
    </div>
  );
}
