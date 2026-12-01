import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Lock, MapPin, PenLine, RotateCcw, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { Analysis, DraftResponse, ImpactLevel, PublicConfig, ReportType } from '../lib/types';
import { IMPACT_LABEL, SCOPE_LABEL } from '../lib/labels';
import { Alert, Spinner } from '../components/ui';

interface FormValues {
  studentName: string;
  phoneNumber: string;
  reportType: ReportType;
  description: string;
  categoryCode: string;
  summary: string;
  location: string;
  affectedService: string;
  durationText: string;
  impactLevel: ImpactLevel | '';
}

type Phase = 'write' | 'review';
interface DraftState { draftId: string; draftToken: string; analysis: Analysis; description: string; reportType: ReportType }

export default function NewReport() {
  const navigate = useNavigate();
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [phase, setPhase] = useState<Phase>('write');
  const [mode, setMode] = useState<'ai' | 'manual'>('ai');
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [busy, setBusy] = useState<'analyze' | 'submit' | null>(null);
  const [error, setError] = useState<{ message: string; canManual?: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const reviewRef = useRef<HTMLDivElement>(null);

  const { register, handleSubmit, watch, setValue, trigger, getValues, setError: setFieldError, formState: { errors } } = useForm<FormValues>({
    defaultValues: { reportType: 'complaint', studentName: '', phoneNumber: '', description: '', categoryCode: '', summary: '', location: '', affectedService: '', durationText: '', impactLevel: '' },
    mode: 'onTouched',
  });

  const reportType = watch('reportType');
  const description = watch('description');
  const location = watch('location');

  useEffect(() => {
    api<PublicConfig>('/public/config').then(setConfig).catch(() => setConfig({ aiEnabled: false, categories: { complaint: [], suggestion: [] } }));
  }, []);

  // Editing the original text or type after analysis invalidates the AI result
  useEffect(() => {
    if (phase === 'review' && mode === 'ai' && draft && (description.trim() !== draft.description || reportType !== draft.reportType)) {
      setDraft(null);
      setPhase('write');
      setNotice('عدّلت نص البلاغ أو نوعه بعد التحليل، لذلك أُلغيت النتيجة السابقة. أعد التحليل أو عبّئ الحقول يدويًا.');
    }
  }, [description, reportType, phase, mode, draft]);

  const scrollToReview = () => setTimeout(() => reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);

  const analyze = async () => {
    setError(null);
    setNotice(null);
    const ok = await trigger(['description', 'reportType']);
    if (!ok) return;
    const { reportType: type, description: text } = getValues();
    setBusy('analyze');
    try {
      // Only the report type and text are sent — never the name or phone number
      const res = await api<DraftResponse>('/public/report-drafts/analyze', { method: 'POST', json: { reportType: type, description: text.trim() } });
      const a = res.analysis;
      setDraft({ draftId: res.draftId, draftToken: res.draftToken, analysis: a, description: text.trim(), reportType: type });
      setValue('categoryCode', a.categoryCode ?? '');
      setValue('summary', a.summary ?? '');
      setValue('location', a.location ?? '');
      setValue('affectedService', a.affectedService ?? '');
      setValue('durationText', a.durationText ?? '');
      setValue('impactLevel', a.impactLevel ?? '');
      setMode('ai');
      setPhase('review');
      scrollToReview();
    } catch (e) {
      const err = e as ApiError;
      setError({ message: err.message, canManual: err.status === 0 || err.status >= 500 || err.status === 429 });
    } finally {
      setBusy(null);
    }
  };

  const startManual = async () => {
    setError(null);
    setNotice(null);
    const ok = await trigger(['description']);
    if (!ok) return;
    setDraft(null);
    setMode('manual');
    const text = getValues('description').trim();
    setValue('summary', text.length > 200 ? `${text.slice(0, 197)}...` : text);
    for (const f of ['categoryCode', 'location', 'affectedService', 'durationText', 'impactLevel'] as const) setValue(f, '');
    setPhase('review');
    scrollToReview();
  };

  const onSubmit = async (v: FormValues) => {
    setError(null);
    setBusy('submit');
    const nul = (s: string) => (s.trim() ? s.trim() : null);
    const confirmedFields = {
      categoryCode: v.categoryCode,
      summary: v.summary.trim(),
      location: nul(v.location),
      affectedService: nul(v.affectedService),
      durationText: nul(v.durationText),
      impactLevel: v.impactLevel || null,
    };
    const body =
      mode === 'ai' && draft
        ? { draftId: draft.draftId, draftToken: draft.draftToken, studentName: v.studentName, phoneNumber: v.phoneNumber, confirmedFields }
        : { reportType: v.reportType, description: v.description.trim(), studentName: v.studentName, phoneNumber: v.phoneNumber, confirmedFields };
    try {
      const res = await api<{ referenceNumber: string }>('/public/reports', { method: 'POST', json: body });
      navigate('/report/success', { state: { referenceNumber: res.referenceNumber }, replace: true });
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 410) {
        setDraft(null);
        setPhase('write');
        setError({ message: err.message });
      } else {
        err.details?.forEach((d) => {
          const name = d.field.replace('confirmedFields.', '') as keyof FormValues;
          setFieldError(name, { message: d.message });
        });
        setError({ message: err.message });
      }
    } finally {
      setBusy(null);
    }
  };

  const categories = config?.categories[reportType] ?? [];
  const analysis = draft?.analysis;
  const locationRequired = reportType === 'complaint';
  const aiEnabled = config?.aiEnabled ?? true;

  return (
    <section className="bg-grid">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:py-14">
        <button type="button" onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
          <ArrowRight className="size-4" /> رجوع
        </button>
        <div className="mb-8">
          <p className="kicker">بلاغ جديد</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">أخبرنا بما يحدث في الشبكة</h1>
          <p className="mt-3 max-w-2xl text-ink-soft">اكتب وصفًا بأسلوبك، ودع الذكاء الاصطناعي يقترح التصنيف والتفاصيل. ستراجع كل شيء قبل الإرسال.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
            {/* Step 1 */}
            <div className="card card-pad sm:p-8">
              <StepHeader n={1} title="بيانات البلاغ" active={phase === 'write'} done={phase === 'review'} />
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="studentName">الاسم</label>
                  <input id="studentName" className="input" placeholder="مثال: سارة أحمد" autoComplete="name" aria-invalid={!!errors.studentName}
                    {...register('studentName', { required: 'الاسم مطلوب', minLength: { value: 2, message: 'الاسم قصير جدًا' }, maxLength: { value: 100, message: 'الحد الأقصى 100 حرف' } })} />
                  {errors.studentName && <p className="field-error">{errors.studentName.message}</p>}
                </div>
                <div>
                  <label className="label" htmlFor="phoneNumber">رقم الهاتف</label>
                  <input id="phoneNumber" className="input ltr text-right" inputMode="tel" placeholder="05xxxxxxxx" autoComplete="tel" aria-invalid={!!errors.phoneNumber}
                    {...register('phoneNumber', { required: 'رقم الهاتف مطلوب', validate: (v) => /^\+?[0-9٠-٩]{7,15}$/.test(v.replace(/[\s-]/g, '')) || 'رقم الهاتف غير صالح' })} />
                  {errors.phoneNumber && <p className="field-error">{errors.phoneNumber.message}</p>}
                </div>
              </div>

              <div className="mt-5">
                <span className="label">نوع البلاغ</span>
                <div className="segmented max-w-sm" role="group" aria-label="نوع البلاغ">
                  {(['complaint', 'suggestion'] as const).map((t) => (
                    <button key={t} type="button" aria-pressed={reportType === t} onClick={() => setValue('reportType', t)}>
                      {t === 'complaint' ? 'شكوى' : 'مقترح'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-end justify-between">
                  <label className="label" htmlFor="description">{reportType === 'complaint' ? 'صف المشكلة' : 'صف مقترحك'}</label>
                  <span className={`mb-1.5 text-xs ${description.length > 2000 ? 'text-danger' : 'text-muted'}`}>{description.length} / 2000</span>
                </div>
                <textarea id="description" rows={5} className="input resize-y leading-relaxed" aria-invalid={!!errors.description}
                  placeholder={reportType === 'complaint' ? 'مثال: في معمل 203 شبكة الواي فاي ضعيفة جدًا والإشارة تختفي من صباح اليوم...' : 'مثال: نقترح إضافة نقاط وصول في الساحة الخارجية لأن التغطية ضعيفة هناك...'}
                  {...register('description', { validate: (v) => (v.trim().length >= 10 ? (v.length <= 2000 || 'الحد الأقصى 2000 حرف') : 'اكتب وصفًا لا يقل عن 10 أحرف') })} />
                {errors.description ? <p className="field-error">{errors.description.message}</p> : <p className="field-hint">اذكر المكان والوقت ومدى تأثير المشكلة إن أمكن — هذا يساعد على دقة التحليل.</p>}
              </div>

              {notice && <div className="mt-5"><Alert tone="info">{notice}</Alert></div>}
              {error && phase === 'write' && (
                <div className="mt-5 space-y-3">
                  <Alert tone="error" title="لم يكتمل التحليل">{error.message}</Alert>
                </div>
              )}

              {phase === 'write' && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {aiEnabled && (
                    <button type="button" className="btn btn-primary btn-lg" onClick={analyze} disabled={busy !== null}>
                      {busy === 'analyze' ? <><Spinner className="size-5" /> جارٍ التحليل...</> : <><Sparkles className="size-5" /> تحليل وتعبئة الحقول بالذكاء الاصطناعي</>}
                    </button>
                  )}
                  {(!aiEnabled || error?.canManual) && (
                    <button type="button" className={`btn ${aiEnabled ? 'btn-ghost' : 'btn-primary btn-lg'}`} onClick={startManual} disabled={busy !== null}>
                      <PenLine className="size-4" /> تعبئة الحقول يدويًا
                    </button>
                  )}
                  {!aiEnabled && <p className="w-full text-sm text-muted">التحليل الذكي غير متاح حاليًا، يمكنك تعبئة التفاصيل بنفسك.</p>}
                </div>
              )}
            </div>

            {/* Step 2 */}
            {phase === 'review' && (
              <div ref={reviewRef} className="card card-pad scroll-mt-24 animate-rise sm:p-8">
                <StepHeader n={2} title={mode === 'ai' ? 'راجع نتائج التحليل' : 'عبّئ تفاصيل البلاغ'} active done={false} />
                <div className="mt-5 space-y-3">
                  {mode === 'ai' && analysis && (
                    <Alert tone="success" title="اقترح الذكاء الاصطناعي القيم التالية">
                      راجعها وعدّل ما تراه غير دقيق. لن يُرسل البلاغ إلا بعد تأكيدك.
                    </Alert>
                  )}
                  {mode === 'ai' && analysis && analysis.scopeStatus !== 'in_scope' && (
                    <Alert tone="warn" title={SCOPE_LABEL[analysis.scopeStatus]}>
                      يبدو أن الوصف قد لا يتعلق بخدمات الشبكات. يمكنك المتابعة وسيراجعه فريق الشبكات بنفسه.
                    </Alert>
                  )}
                  {mode === 'ai' && analysis?.reviewNote && <Alert tone="info">{analysis.reviewNote}</Alert>}
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="categoryCode">التصنيف</label>
                    <select id="categoryCode" className={`input ${mode === 'ai' && !analysis?.categoryCode ? 'input-attention' : ''}`} aria-invalid={!!errors.categoryCode}
                      {...register('categoryCode', { required: 'اختر التصنيف' })}>
                      <option value="">— اختر التصنيف —</option>
                      {categories.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                    </select>
                    {errors.categoryCode ? <p className="field-error">{errors.categoryCode.message}</p> : mode === 'ai' && !analysis?.categoryCode && <p className="field-hint">لم يتمكن التحليل من تحديد التصنيف، اختره بنفسك.</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="summary">ملخص المشكلة</label>
                    <textarea id="summary" rows={2} className="input resize-y" aria-invalid={!!errors.summary}
                      {...register('summary', { validate: (v) => (v.trim().length >= 5 ? (v.length <= 500 || 'الحد الأقصى 500 حرف') : 'الملخص قصير جدًا') })} />
                    {errors.summary && <p className="field-error">{errors.summary.message}</p>}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="location">الموقع {locationRequired ? '' : <span className="font-normal text-muted">(اختياري)</span>}</label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                      <input id="location" className={`input pr-9 ${!location.trim() && locationRequired ? 'input-attention' : ''}`} placeholder="مثال: معمل 203، المكتبة، مبنى B الدور الثاني" aria-invalid={!!errors.location}
                        {...register('location', { validate: (v) => (!locationRequired || v.trim().length >= 2 || 'اكتب موقع المشكلة'), maxLength: { value: 255, message: 'الحد الأقصى 255 حرف' } })} />
                    </div>
                    {errors.location ? <p className="field-error">{errors.location.message}</p> : mode === 'ai' && !analysis?.location && <p className="field-hint">لم تذكر موقعًا في وصفك، اكتبه هنا حتى يصل الفريق للمكان الصحيح.</p>}
                  </div>
                  <div>
                    <label className="label" htmlFor="affectedService">الخدمة المتأثرة <span className="font-normal text-muted">(اختياري)</span></label>
                    <input id="affectedService" className="input" placeholder="مثال: شبكة Wi-Fi" {...register('affectedService', { maxLength: { value: 150, message: 'الحد الأقصى 150 حرف' } })} />
                  </div>
                  <div>
                    <label className="label" htmlFor="durationText">مدة المشكلة <span className="font-normal text-muted">(اختياري)</span></label>
                    <input id="durationText" className="input" placeholder="مثال: منذ صباح اليوم" {...register('durationText', { maxLength: { value: 100, message: 'الحد الأقصى 100 حرف' } })} />
                  </div>
                  <div className="sm:col-span-2">
                    <span className="label">مستوى التأثير</span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {(['', 'low', 'medium', 'high', 'unknown'] as const).map((lvl) => (
                        <label key={lvl || 'none'} className="cursor-pointer">
                          <input type="radio" value={lvl} className="peer sr-only" {...register('impactLevel')} />
                          <span className="block rounded-xl border border-line-strong px-3 py-2 text-center text-sm font-medium text-ink-soft transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                            {lvl ? IMPACT_LABEL[lvl] : 'غير محدد'}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {error && <div className="mt-6"><Alert tone="error" title="تعذر إرسال البلاغ">{error.message}</Alert></div>}

                <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={busy !== null}>
                    {busy === 'submit' ? <><Spinner className="size-5" /> جارٍ الإرسال...</> : <><Send className="size-5" /> تأكيد وإرسال البلاغ</>}
                  </button>
                  {mode === 'ai' && aiEnabled && (
                    <button type="button" className="btn btn-ghost" onClick={() => { setPhase('write'); setDraft(null); }} disabled={busy !== null}>
                      <RotateCcw className="size-4" /> تعديل النص وإعادة التحليل
                    </button>
                  )}
                  {mode === 'manual' && (
                    <button type="button" className="btn btn-ghost" onClick={() => setPhase('write')} disabled={busy !== null}>رجوع</button>
                  )}
                </div>
              </div>
            )}
          </form>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="card card-pad">
              <p className="flex items-center gap-2 font-display font-semibold"><ShieldCheck className="size-5 text-primary" /> خصوصيتك</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">اسمك ورقم هاتفك لا يُرسلان إلى الذكاء الاصطناعي إطلاقًا، ويُحفظ رقم الهاتف مشفرًا ولا يراه إلا مسؤول الشبكات.</p>
            </div>
            <div className="card card-pad">
              <p className="flex items-center gap-2 font-display font-semibold"><Info className="size-5 text-primary" /> لوصف أدق</p>
              <ul className="mt-3 space-y-2 text-sm text-ink-soft">
                <li>• أين؟ اسم المبنى أو المعمل أو القاعة</li>
                <li>• متى؟ منذ متى بدأت المشكلة</li>
                <li>• ما الذي تأثر؟ الإنترنت، Wi-Fi، منصة معينة</li>
              </ul>
            </div>
            <div className="flex items-center gap-2 px-2 text-xs text-muted"><Lock className="size-3.5" /> لا يُحفظ البلاغ إلا بعد ضغط «تأكيد وإرسال».</div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function StepHeader({ n, title, active, done }: { n: number; title: string; active: boolean; done: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`grid size-9 place-items-center rounded-full font-display text-sm font-bold ${done ? 'bg-signal text-ink' : active ? 'bg-ink text-paper' : 'bg-paper-2 text-muted'}`}>{done ? '✓' : n}</span>
      <h2 className="text-xl font-semibold">{title}</h2>
    </div>
  );
}

