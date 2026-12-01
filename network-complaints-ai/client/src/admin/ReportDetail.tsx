import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Bot, Clock, Copy, MapPin, MessageSquare, Phone, Send, Sparkles, User } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { ReportDetail, ReportStatus } from '../lib/types';
import { FIELD_LABEL, formatDate, IMPACT_LABEL, SCOPE_LABEL, STATUS_LABEL, TYPE_LABEL } from '../lib/labels';
import { Alert, ImpactBadge, Spinner, StatusBadge } from '../components/ui';

export default function ReportDetailPage() {
  const { id } = useParams();
  const [r, setR] = useState<ReportDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState<ReportStatus | ''>('');
  const [statusNote, setStatusNote] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<'status' | 'note' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = () => api<ReportDetail>(`/admin/reports/${id}`).then(setR).catch((e: ApiError) => setError(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="space-y-4"><BackLink /><Alert tone="error" title="تعذر فتح البلاغ">{error}</Alert></div>;
  if (!r) return <div className="grid place-items-center py-32"><Spinner className="size-8 text-primary" /></div>;

  const changeStatus = async () => {
    if (!nextStatus) return;
    setBusy('status'); setActionError(null);
    try {
      await api(`/admin/reports/${r.id}/status`, { method: 'PATCH', json: { status: nextStatus, note: statusNote || null } });
      setNextStatus(''); setStatusNote('');
      await load();
    } catch (e) { setActionError((e as ApiError).message); } finally { setBusy(null); }
  };
  const addNote = async () => {
    if (!note.trim()) return;
    setBusy('note'); setActionError(null);
    try {
      await api(`/admin/reports/${r.id}/notes`, { method: 'POST', json: { body: note } });
      setNote('');
      await load();
    } catch (e) { setActionError((e as ApiError).message); } finally { setBusy(null); }
  };

  const ai = r.aiAnalysis?.result;
  const compare = ['categoryCode', 'summary', 'location', 'affectedService', 'durationText', 'impactLevel'] as const;
  const finalValue = (k: (typeof compare)[number]) => {
    if (k === 'categoryCode') return r.categoryName;
    if (k === 'impactLevel') return r.impactLevel ? IMPACT_LABEL[r.impactLevel] : null;
    return r[k];
  };
  const aiValue = (k: (typeof compare)[number]) => {
    if (!ai) return null;
    if (k === 'categoryCode') return ai.categoryCode ? (ai.categoryCode === r.categoryCode ? r.categoryName : ai.categoryCode) : null;
    if (k === 'impactLevel') return ai.impactLevel ? IMPACT_LABEL[ai.impactLevel] : null;
    return ai[k];
  };

  return (
    <div className="space-y-6">
      <BackLink />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge ${r.reportType === 'complaint' ? 'badge-neutral' : 'badge-signal'}`}>{TYPE_LABEL[r.reportType]}</span>
            <StatusBadge status={r.status} />
            {r.analysisSource === 'ai' ? <span className="badge badge-ink"><Sparkles className="size-3" /> حلله الذكاء الاصطناعي</span> : <span className="badge badge-neutral">تعبئة يدوية</span>}
          </div>
          <h1 className="ltr mt-3 text-right font-display text-3xl font-bold">{r.referenceNumber}</h1>
          <p className="mt-1 text-sm text-muted">أُرسل {formatDate(r.createdAt)}</p>
        </div>
        {r.similarCount > 0 && r.location && (
          <Link to={`/admin/reports?category=${r.categoryCode}&location=${encodeURIComponent(r.location)}`} className="rounded-2xl border border-warn/50 bg-warn-soft px-4 py-3 text-sm transition hover:shadow-[var(--shadow-card)]">
            <b>{r.similarCount}</b> بلاغات مشابهة (نفس التصنيف والموقع) خلال 30 يومًا ←
          </Link>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="card card-pad">
            <h2 className="text-lg font-semibold">{r.summary}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Info icon={MapPin} label="الموقع" value={r.location} />
              <Info icon={Clock} label="مدة المشكلة" value={r.durationText} />
              <Info label="التصنيف" value={r.categoryName} />
              <Info label="الخدمة المتأثرة" value={r.affectedService} />
              <div><p className="text-xs text-muted">مستوى التأثير</p><div className="mt-1"><ImpactBadge level={r.impactLevel} /></div></div>
              {r.scopeStatus && <Info label="نطاق البلاغ" value={SCOPE_LABEL[r.scopeStatus]} />}
            </div>
            <div className="mt-6">
              <p className="text-xs font-semibold text-muted">النص الأصلي كما كتبه مقدم البلاغ</p>
              <blockquote className="mt-2 whitespace-pre-wrap rounded-2xl border-r-4 border-primary bg-paper p-4 leading-relaxed">{r.originalDescription}</blockquote>
            </div>
          </div>

          {ai && (
            <div className="card card-pad">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-semibold"><Bot className="size-5 text-primary" /> اقتراح الذكاء الاصطناعي مقابل القيمة النهائية</h2>
                <span className="ltr text-xs text-muted">{r.aiAnalysis?.modelId}{r.aiAnalysis?.latencyMs ? ` · ${(r.aiAnalysis.latencyMs / 1000).toFixed(1)}s` : ''}</span>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="table">
                  <thead><tr><th>الحقل</th><th>اقتراح AI</th><th>القيمة المعتمدة</th></tr></thead>
                  <tbody>
                    {compare.map((k) => {
                      const edited = r.editedFields.includes(k);
                      return (
                        <tr key={k} className={edited ? 'bg-warn-soft/40' : ''}>
                          <td className="text-sm font-semibold">{FIELD_LABEL[k]}{edited && <span className="badge badge-warn mr-2">عُدّل</span>}</td>
                          <td className="text-sm text-ink-soft">{aiValue(k) ?? <span className="text-muted">فارغ</span>}</td>
                          <td className="text-sm font-medium">{finalValue(k) ?? <span className="text-muted">فارغ</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {ai.reviewNote && <p className="mt-3 text-sm text-muted">ملاحظة التحليل: {ai.reviewNote}</p>}
            </div>
          )}

          <div className="card card-pad">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><MessageSquare className="size-5 text-primary" /> ملاحظات الفريق</h2>
            <div className="mt-4 flex gap-2">
              <textarea className="input min-h-[46px] flex-1 resize-y" rows={2} placeholder="أضف ملاحظة داخلية (لا تظهر لمقدم البلاغ)..." value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
              <button className="btn btn-primary self-start" onClick={addNote} disabled={!note.trim() || busy !== null}>{busy === 'note' ? <Spinner /> : <Send className="size-4" />}</button>
            </div>
            <ul className="mt-4 space-y-3">
              {r.notes.map((n) => (
                <li key={n.id} className="rounded-2xl bg-paper p-3.5">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{n.body}</p>
                  <p className="mt-1.5 text-xs text-muted">{n.adminName} · {formatDate(n.createdAt)}</p>
                </li>
              ))}
              {r.notes.length === 0 && <li className="text-sm text-muted">لا توجد ملاحظات بعد.</li>}
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card card-pad">
            <h2 className="text-lg font-semibold">تحديث الحالة</h2>
            {r.allowedNextStatuses.length === 0 ? (
              <p className="mt-3 text-sm text-muted">البلاغ مغلق ولا يمكن تغيير حالته.</p>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {r.allowedNextStatuses.map((s) => (
                    <button key={s} type="button" onClick={() => setNextStatus(s)} className={`btn btn-sm ${nextStatus === s ? 'btn-primary' : 'btn-ghost'}`}>{STATUS_LABEL[s]}</button>
                  ))}
                </div>
                {nextStatus && (
                  <>
                    <textarea className="input" rows={2} placeholder="ملاحظة على التغيير (اختياري)" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} maxLength={1000} />
                    <button className="btn btn-signal w-full" onClick={changeStatus} disabled={busy !== null}>
                      {busy === 'status' ? <Spinner /> : null} تأكيد النقل إلى «{STATUS_LABEL[nextStatus]}»
                    </button>
                  </>
                )}
              </div>
            )}
            {actionError && <div className="mt-3"><Alert tone="error">{actionError}</Alert></div>}
          </div>

          <div className="card card-pad">
            <h2 className="text-lg font-semibold">مقدم البلاغ</h2>
            <div className="mt-4 space-y-3 text-sm">
              <p className="flex items-center gap-2"><User className="size-4 text-muted" /> {r.studentName}</p>
              {r.phoneNumber && (
                <p className="flex items-center gap-2">
                  <Phone className="size-4 text-muted" />
                  <a href={`tel:${r.phoneNumber}`} className="ltr font-medium hover:text-primary">{r.phoneNumber}</a>
                  <button className="text-muted hover:text-ink" onClick={() => navigator.clipboard?.writeText(r.phoneNumber ?? '')} aria-label="نسخ الرقم"><Copy className="size-3.5" /></button>
                </p>
              )}
            </div>
          </div>

          <div className="card card-pad">
            <h2 className="text-lg font-semibold">سجل البلاغ</h2>
            <ol className="relative mt-4 space-y-5 border-r-2 border-line pr-5">
              {[...r.events].reverse().map((e, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -right-[27px] top-1 size-3 rounded-full ring-4 ring-card ${i === 0 ? 'bg-signal-strong' : 'bg-line-strong'}`} />
                  <p className="text-sm font-semibold">
                    {e.eventType === 'created' ? 'تم إنشاء البلاغ' : <>نُقل {e.oldStatus && `من «${STATUS_LABEL[e.oldStatus]}» `}إلى «{e.newStatus && STATUS_LABEL[e.newStatus]}»</>}
                  </p>
                  {e.note && <p className="mt-0.5 text-sm text-ink-soft">{e.note}</p>}
                  <p className="mt-0.5 text-xs text-muted">{e.actor} · {formatDate(e.createdAt)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return <Link to="/admin/reports" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"><ArrowRight className="size-4" /> كل البلاغات</Link>;
}

function Info({ icon: Icon, label, value }: { icon?: typeof MapPin; label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 flex items-center gap-1.5 font-medium">{Icon && <Icon className="size-4 text-primary" />}{value ?? <span className="font-normal text-muted">غير محدد</span>}</p>
    </div>
  );
}
