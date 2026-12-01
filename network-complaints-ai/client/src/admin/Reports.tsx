import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, FileSearch, Search, Sparkles, X } from 'lucide-react';
import { api, apiUrl } from '../lib/api';
import type { PublicConfig, ReportListItem } from '../lib/types';
import { formatDate, STATUS_LABEL, STATUS_ORDER, TYPE_LABEL } from '../lib/labels';
import { Alert, EmptyState, ImpactBadge, Spinner, StatusBadge } from '../components/ui';

interface ListResponse { items: ReportListItem[]; total: number; page: number; pageSize: number }
const FILTER_KEYS = ['type', 'status', 'category', 'q', 'location', 'from', 'to'] as const;

export default function Reports() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState<ListResponse | null>(null);
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(params.get('q') ?? '');

  const query = useMemo(() => {
    const p = new URLSearchParams();
    for (const k of [...FILTER_KEYS, 'page'] as const) { const v = params.get(k); if (v) p.set(k, v); }
    return p.toString();
  }, [params]);

  useEffect(() => { api<PublicConfig>('/public/config').then(setConfig).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    setError(null);
    api<ListResponse>(`/admin/reports${query ? `?${query}` : ''}`)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [query]);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => { if ((params.get('q') ?? '') !== search.trim()) update('q', search.trim()); }, 350);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }

  const type = params.get('type') ?? '';
  const categories = config ? (type ? config.categories[type as 'complaint' | 'suggestion'] : [...config.categories.complaint, ...config.categories.suggestion]) : [];
  const hasFilters = FILTER_KEYS.some((k) => params.get(k));
  const page = data?.page ?? 1;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const exportQuery = new URLSearchParams(query); exportQuery.delete('page');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">إدارة البلاغات</p>
          <h1 className="mt-1 text-3xl font-bold">البلاغات {data && <span className="text-lg font-medium text-muted">({data.total})</span>}</h1>
        </div>
        <a href={apiUrl(`/admin/reports/export.csv${exportQuery.toString() ? `?${exportQuery}` : ''}`)} className="btn btn-ghost"><Download className="size-4" /> تصدير Excel (CSV)</a>
      </div>

      <div className="card card-pad space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input className="input pr-10" placeholder="ابحث برقم البلاغ، الاسم، الموقع أو نص المشكلة..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="بحث" />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <select className="input" value={type} onChange={(e) => { const n = new URLSearchParams(params); if (e.target.value) n.set('type', e.target.value); else n.delete('type'); n.delete('category'); n.delete('page'); setParams(n, { replace: true }); }} aria-label="النوع">
            <option value="">كل الأنواع</option><option value="complaint">شكاوى</option><option value="suggestion">مقترحات</option>
          </select>
          <select className="input" value={params.get('status') ?? ''} onChange={(e) => update('status', e.target.value)} aria-label="الحالة">
            <option value="">كل الحالات</option>
            {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <select className="input md:col-span-1 xl:col-span-2" value={params.get('category') ?? ''} onChange={(e) => update('category', e.target.value)} aria-label="التصنيف">
            <option value="">كل التصنيفات</option>
            {categories.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
          <input type="date" className="input" value={params.get('from') ?? ''} onChange={(e) => update('from', e.target.value)} aria-label="من تاريخ" title="من تاريخ" />
          <input type="date" className="input" value={params.get('to') ?? ''} onChange={(e) => update('to', e.target.value)} aria-label="إلى تاريخ" title="إلى تاريخ" />
        </div>
        {hasFilters && (
          <div className="flex flex-wrap items-center gap-2">
            {params.get('location') && <span className="badge badge-primary">الموقع: {params.get('location')}</span>}
            <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setParams(new URLSearchParams(), { replace: true }); }}><X className="size-3.5" /> مسح الفلاتر</button>
          </div>
        )}
      </div>

      {error && <Alert tone="error">{error}</Alert>}

      <div className="card overflow-hidden">
        {loading && !data ? (
          <div className="grid place-items-center py-20"><Spinner className="size-7 text-primary" /></div>
        ) : data && data.items.length === 0 ? (
          <EmptyState icon={<FileSearch className="size-7" />} title="لا توجد بلاغات مطابقة" text={hasFilters ? 'جرّب تغيير الفلاتر أو البحث بكلمة أخرى.' : 'لم يصل أي بلاغ بعد.'} />
        ) : data && (
          <>
            <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
              <table className="table min-w-[900px]">
                <thead>
                  <tr><th>رقم البلاغ</th><th>الملخص</th><th>التصنيف</th><th>الموقع</th><th>الأثر</th><th>الحالة</th><th>التاريخ</th></tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id} className="cursor-pointer" onClick={() => navigate(`/admin/reports/${r.id}`)}>
                      <td>
                        <Link to={`/admin/reports/${r.id}`} className="ltr font-display text-sm font-semibold hover:text-primary" onClick={(e) => e.stopPropagation()}>{r.referenceNumber}</Link>
                        <div className="mt-1 flex gap-1">
                          <span className={`badge ${r.reportType === 'complaint' ? 'badge-neutral' : 'badge-signal'}`}>{TYPE_LABEL[r.reportType]}</span>
                          {r.analysisSource === 'ai' && <span className="badge badge-ink" title={r.wasAiEdited ? 'حلله AI وعدّله المستخدم' : 'حلله AI'}><Sparkles className="size-3" />{r.wasAiEdited ? 'معدّل' : 'AI'}</span>}
                        </div>
                      </td>
                      <td className="max-w-xs"><p className="line-clamp-2 font-medium">{r.summary}</p><p className="mt-0.5 text-xs text-muted">{r.studentName}</p></td>
                      <td className="text-sm">{r.categoryName}</td>
                      <td className="text-sm">{r.location ?? <span className="text-muted">—</span>}</td>
                      <td><ImpactBadge level={r.impactLevel} /></td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="whitespace-nowrap text-xs text-muted">{formatDate(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
              <span className="text-muted">صفحة {page} من {pages}</span>
              <div className="flex gap-2">
                <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => update('page', String(page - 1))}><ChevronRight className="size-4" /> السابق</button>
                <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => update('page', String(page + 1))}>التالي <ChevronLeft className="size-4" /></button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
