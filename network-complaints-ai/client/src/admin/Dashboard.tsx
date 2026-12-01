import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowLeft, CheckCircle2, FileText, Inbox, Lightbulb, MapPin, MessageSquareWarning, RefreshCw, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { DashboardSummary, ReportStatus } from '../lib/types';
import { formatDate, formatDay, formatNumber, STATUS_LABEL, STATUS_ORDER } from '../lib/labels';
import { Alert, EmptyState, StatusBadge } from '../components/ui';

const PERIODS = [
  { v: 7, label: '7 أيام' },
  { v: 30, label: '30 يومًا' },
  { v: 90, label: '90 يومًا' },
  { v: 0, label: 'الكل' },
];

// Chart colors read from the design tokens so charts follow the theme
const css = (name: string) => `var(--color-${name})`;
const STATUS_COLOR: Record<ReportStatus, string> = {
  submitted: css('info'),
  under_review: css('warn'),
  in_progress: css('primary'),
  completed: css('ok'),
  closed: css('line-strong'),
};

export default function Dashboard() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = (d = days) => {
    setLoading(true);
    setError(null);
    api<DashboardSummary>(`/admin/dashboard/summary${d ? `?days=${d}` : ''}`)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => load(days), [days]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">نظرة عامة</p>
          <h1 className="mt-1 text-3xl font-bold">لوحة التحكم</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="segmented" role="group" aria-label="الفترة الزمنية">
            {PERIODS.map((p) => (
              <button key={p.v} type="button" aria-pressed={days === p.v} onClick={() => setDays(p.v)} className="!px-3 !py-1.5 text-sm">{p.label}</button>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => load()} aria-label="تحديث"><RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} /></button>
        </div>
      </div>

      {error && <Alert tone="error" title="تعذر تحميل الإحصائيات">{error}</Alert>}

      {!data && loading ? <DashboardSkeleton /> : data && (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Kpi icon={FileText} label="إجمالي البلاغات" value={data.totalReports} tone="ink" />
            <Kpi icon={Inbox} label="بلاغات مفتوحة" value={data.openReports} tone="warn" hint="جديد + مراجعة + معالجة" />
            <Kpi icon={CheckCircle2} label="مكتملة / مغلقة" value={data.resolvedReports} tone="ok" />
            <Kpi icon={Sparkles} label="عدّلها المستخدم بعد AI" value={data.aiEditRate} suffix="%" tone="signal" hint={`من ${data.aiAssisted} بلاغًا حلله الذكاء الاصطناعي`} />
          </div>

          {data.totalReports === 0 ? (
            <div className="card"><EmptyState icon={<Inbox className="size-7" />} title="لا توجد بلاغات في هذه الفترة" text="ستظهر الإحصائيات هنا فور وصول أول بلاغ من الطلاب." /></div>
          ) : (
            <>
              <div className="grid gap-4 xl:grid-cols-3">
                {/* Repeated groups */}
                <div className="card card-pad xl:col-span-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="flex items-center gap-2 text-lg font-semibold"><AlertTriangle className="size-5 text-warn" /> مشكلات متكررة تستحق الانتباه</h2>
                      <p className="mt-1 text-sm text-muted">بلاغات بنفس التصنيف والموقع. التكرار مؤشر للمتابعة وليس تأكيدًا لسبب واحد.</p>
                    </div>
                  </div>
                  {data.repeatedGroups.length === 0 ? (
                    <p className="mt-6 rounded-xl bg-paper p-4 text-sm text-muted">لا توجد مجموعات متكررة حاليًا.</p>
                  ) : (
                    <ul className="mt-5 space-y-2.5">
                      {data.repeatedGroups.map((g) => (
                        <li key={g.categoryCode + g.location}>
                          <Link to={`/admin/reports?category=${g.categoryCode}&location=${encodeURIComponent(g.location)}`}
                            className="group flex items-center gap-4 rounded-2xl border border-line bg-paper/50 p-3.5 transition hover:border-warn hover:bg-warn-soft/50">
                            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-ink font-display text-lg font-bold text-signal">{g.count}</span>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold">{g.categoryName}</p>
                              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft"><MapPin className="size-3.5" /> {g.location}<span className="text-muted">· آخر بلاغ {formatDate(g.lastAt)}</span></p>
                            </div>
                            <ArrowLeft className="size-4 text-muted transition group-hover:-translate-x-1" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Status donut */}
                <div className="card card-pad">
                  <h2 className="text-lg font-semibold">حالات البلاغات</h2>
                  <div className="relative mt-2 h-48">
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={STATUS_ORDER.map((s) => ({ name: STATUS_LABEL[s], value: data.statusCounts[s], key: s }))} dataKey="value" innerRadius={58} outerRadius={82} paddingAngle={2} stroke="none">
                          {STATUS_ORDER.map((s) => <Cell key={s} fill={STATUS_COLOR[s]} />)}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                      <div><p className="font-display text-3xl font-bold">{formatNumber(data.totalReports)}</p><p className="text-xs text-muted">بلاغ</p></div>
                    </div>
                  </div>
                  <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    {STATUS_ORDER.map((s) => (
                      <li key={s} className="flex items-center justify-between rounded-lg bg-paper px-2.5 py-1.5">
                        <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: STATUS_COLOR[s] }} />{STATUS_LABEL[s]}</span>
                        <b>{data.statusCounts[s]}</b>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid gap-4 xl:grid-cols-5">
                {/* Categories */}
                <div className="card card-pad xl:col-span-3">
                  <h2 className="text-lg font-semibold">أكثر التصنيفات تكرارًا</h2>
                  <ul className="mt-4 space-y-3">
                    {data.categoryCounts.map((c) => (
                      <li key={c.categoryCode}>
                        <div className="flex items-center justify-between text-sm"><span>{c.name}</span><b>{c.count}</b></div>
                        <div className="mt-1.5 h-2.5 rounded-full bg-paper-2"><div className={`h-2.5 rounded-full ${c.reportType === 'suggestion' ? 'bg-signal-strong' : 'bg-primary'}`} style={{ width: `${(c.count / (data.categoryCounts[0]?.count || 1)) * 100}%` }} /></div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" /> شكاوى</span>
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-signal-strong" /> مقترحات</span>
                  </div>
                </div>

                {/* Top locations */}
                <div className="card card-pad xl:col-span-2">
                  <h2 className="text-lg font-semibold">المواقع الأكثر بلاغات</h2>
                  <ul className="mt-4 space-y-3">
                    {data.topLocations.map((l) => {
                      const max = data.topLocations[0]?.count || 1;
                      return (
                        <li key={l.location}>
                          <div className="flex items-center justify-between text-sm"><span className="flex items-center gap-1.5"><MapPin className="size-3.5 text-muted" /> {l.location}</span><b>{l.count}</b></div>
                          <div className="mt-1.5 h-2 rounded-full bg-paper-2"><div className="h-2 rounded-full bg-ink" style={{ width: `${(l.count / max) * 100}%` }} /></div>
                        </li>
                      );
                    })}
                    {data.topLocations.length === 0 && <li className="text-sm text-muted">لا توجد مواقع مسجلة.</li>}
                  </ul>
                </div>
              </div>

              <div className="grid gap-4 xl:grid-cols-3">
                {/* Trend */}
                <div className="card card-pad xl:col-span-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">البلاغات عبر الزمن</h2>
                    <div className="flex gap-3 text-xs text-muted">
                      <span className="flex items-center gap-1.5"><MessageSquareWarning className="size-3.5 text-primary" /> شكاوى {formatNumber(data.complaints)}</span>
                      <span className="flex items-center gap-1.5"><Lightbulb className="size-3.5 text-signal-strong" /> مقترحات {formatNumber(data.suggestions)}</span>
                    </div>
                  </div>
                  <div className="mt-4 h-60">
                    <ResponsiveContainer>
                      <AreaChart data={data.trend} margin={{ left: -20, right: 8 }}>
                        <defs>
                          <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={css('primary')} stopOpacity={0.35} /><stop offset="100%" stopColor={css('primary')} stopOpacity={0} /></linearGradient>
                          <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={css('signal-strong')} stopOpacity={0.35} /><stop offset="100%" stopColor={css('signal-strong')} stopOpacity={0} /></linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke={css('line')} />
                        <XAxis dataKey="day" reversed tickFormatter={formatDay} tick={{ fontSize: 11, fill: css('muted') }} axisLine={false} tickLine={false} minTickGap={24} />
                        <YAxis allowDecimals={false} orientation="right" tick={{ fontSize: 11, fill: css('muted') }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} labelFormatter={(l: string) => formatDay(l)} />
                        <Area type="monotone" dataKey="complaints" name="شكاوى" stroke={css('primary')} strokeWidth={2} fill="url(#gC)" />
                        <Area type="monotone" dataKey="suggestions" name="مقترحات" stroke={css('signal-strong')} strokeWidth={2} fill="url(#gS)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Recent */}
                <div className="card card-pad">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">أحدث البلاغات</h2>
                    <Link to="/admin/reports" className="text-sm font-semibold text-primary hover:underline">عرض الكل</Link>
                  </div>
                  <ul className="mt-4 divide-y divide-line">
                    {data.recent.map((r) => (
                      <li key={r.id}>
                        <Link to={`/admin/reports/${r.id}`} className="block py-3 transition hover:opacity-80">
                          <div className="flex items-center justify-between gap-2">
                            <span className="ltr font-display text-xs font-semibold text-muted">{r.referenceNumber}</span>
                            <StatusBadge status={r.status} />
                          </div>
                          <p className="mt-1 line-clamp-1 text-sm font-medium">{r.summary}</p>
                          <p className="mt-0.5 text-xs text-muted">{r.categoryName}{r.location ? ` · ${r.location}` : ''}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

const tooltipStyle = { borderRadius: 12, border: '1px solid var(--color-line)', fontFamily: 'var(--font-sans)', direction: 'rtl' as const, fontSize: 13 };

const KPI_TONE = {
  ink: 'bg-ink text-signal',
  warn: 'bg-warn-soft text-[oklch(0.5_0.12_60)]',
  ok: 'bg-ok-soft text-ok',
  signal: 'bg-signal-soft text-[oklch(0.42_0.12_130)]',
};

function Kpi({ icon: Icon, label, value, suffix, tone, hint }: { icon: typeof FileText; label: string; value: number; suffix?: string; tone: keyof typeof KPI_TONE; hint?: string }) {
  return (
    <div className="card card-pad">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-ink-soft">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl ${KPI_TONE[tone]}`}><Icon className="size-5" /></span>
      </div>
      <p className="mt-3 font-display text-3xl font-bold sm:text-4xl">{formatNumber(value)}{suffix}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-32" />)}</div>
      <div className="grid gap-4 xl:grid-cols-3"><div className="skeleton h-72 xl:col-span-2" /><div className="skeleton h-72" /></div>
    </div>
  );
}
