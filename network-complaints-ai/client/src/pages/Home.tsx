import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3, FileText, Lock, MapPin, ShieldCheck, Sparkles, UserCheck, Wifi, Zap, Clock, Activity } from 'lucide-react';
import { SignalIcon } from '../components/ui';

const STEPS = [
  { icon: FileText, title: 'اكتب مشكلتك بلغتك', text: 'صف ما يحدث بأسلوبك: «النت يقطع في المعمل من الصباح» تكفي.' },
  { icon: Sparkles, title: 'الذكاء الاصطناعي يعبّئ الحقول', text: 'يستخرج التصنيف والموقع والمدة ومستوى التأثير من وصفك تلقائيًا.' },
  { icon: UserCheck, title: 'راجع وأرسل', text: 'تراجع النتائج وتصحح أي حقل، ثم تؤكد الإرسال وتحصل على رقم مرجعي.' },
];

const ISSUES = ['انقطاع الإنترنت', 'بطء الشبكة', 'ضعف إشارة Wi-Fi', 'تعذر الاتصال بـ Wi-Fi', 'مشكلة تسجيل الدخول', 'تعذر الوصول للمنصة'];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="px-3 pt-3 sm:px-5 sm:pt-5">
        <div className="surface-ink relative mx-auto max-w-7xl overflow-hidden rounded-[2rem]">
          <div className="bg-grid-dark absolute inset-0 opacity-70" aria-hidden />
          <HeroArcs />
          <div className="relative grid gap-12 px-6 py-14 sm:px-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
            <div className="animate-rise">
              <span className="badge badge-ink border border-signal/30"><Sparkles className="size-3.5" /> مدعوم بالذكاء الاصطناعي</span>
              <h1 className="mt-6 text-4xl font-bold leading-[1.25] sm:text-5xl lg:text-[3.4rem]">
                مشكلة في الشبكة؟
                <br />
                <span className="text-signal">اكتبها بكلماتك</span> ونحن نرتّبها.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-paper/75">
                منصة لاستقبال شكاوى ومقترحات خدمات الشبكات داخل المؤسسة التعليمية. يحلل الذكاء الاصطناعي وصفك ويحوّله إلى بلاغ منظم يصل مباشرة إلى فريق الشبكات.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/report/new" className="btn btn-signal btn-lg">
                  تقديم بلاغ الآن <ArrowLeft className="size-5" />
                </Link>
                <a href="#how" className="btn btn-ghost-dark btn-lg">كيف يعمل؟</a>
              </div>
              <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-paper/65">
                <span className="inline-flex items-center gap-2"><Lock className="size-4 text-signal" /> بدون تسجيل دخول</span>
                <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-signal" /> بياناتك لا تُرسل للذكاء الاصطناعي</span>
                <span className="inline-flex items-center gap-2"><Zap className="size-4 text-signal" /> أقل من دقيقة</span>
              </div>
            </div>
            <DemoCard />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <p className="kicker">ثلاث خطوات فقط</p>
        <h2 className="mt-2 text-3xl font-bold sm:text-4xl">من وصف عادي إلى بلاغ منظّم</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card card-pad relative overflow-hidden">
              <span className="absolute -left-2 -top-5 font-display text-[6rem] font-bold leading-none text-paper-2">{i + 1}</span>
              <div className="relative">
                <span className="grid size-12 place-items-center rounded-2xl bg-ink text-signal"><s.icon className="size-6" /></span>
                <h3 className="mt-5 text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* What we handle + admin value */}
      <section className="border-y border-line bg-paper-2/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-2">
          <div>
            <p className="kicker">ماذا يمكنك الإبلاغ عنه؟</p>
            <h2 className="mt-2 text-3xl font-bold">كل ما يتعلق بخدمات الشبكات</h2>
            <p className="mt-4 leading-relaxed text-ink-soft">
              شكاوى الأعطال اليومية، أو مقترحات لتحسين التغطية والسرعة. لا تحتاج لمعرفة المصطلحات التقنية — اكتب كما تتكلم.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {ISSUES.map((t) => (
                <span key={t} className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-card px-4 py-2 text-sm font-medium">
                  <Wifi className="size-4 text-primary" /> {t}
                </span>
              ))}
            </div>
          </div>
          <div className="card card-pad">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-signal text-ink"><BarChart3 className="size-5" /></span>
              <div>
                <p className="font-display font-semibold">لفريق الشبكات</p>
                <p className="text-sm text-muted">لوحة تحكم تكشف المشكلات المتكررة</p>
              </div>
            </div>
            <ul className="mt-6 space-y-4 text-sm">
              {[
                ['إحصائيات حقيقية', 'محسوبة من البلاغات المحفوظة، وليست تخمينات من الذكاء الاصطناعي.'],
                ['اكتشاف التكرار', 'تجميع البلاغات المتشابهة حسب التصنيف والموقع.'],
                ['متابعة الحالة', 'من «جديد» حتى «مغلق» مع سجل كامل لكل تغيير.'],
                ['مقارنة AI بالمراجعة البشرية', 'حفظ اقتراح الذكاء الاصطناعي والقيمة النهائية بشكل منفصل.'],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                  <span><b className="font-semibold">{t}:</b> <span className="text-ink-soft">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="card relative flex flex-col items-start justify-between gap-6 overflow-hidden p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
          <div className="relative">
            <h2 className="text-2xl font-bold sm:text-3xl">لاحظت مشكلة في الشبكة اليوم؟</h2>
            <p className="mt-2 text-ink-soft">بلاغك يساعد فريق الشبكات على معرفة أين يجب أن يتدخل أولًا.</p>
          </div>
          <Link to="/report/new" className="btn btn-primary btn-lg relative">ابدأ البلاغ <ArrowLeft className="size-5" /></Link>
        </div>
      </section>
    </>
  );
}

function HeroArcs() {
  return (
    <svg className="pointer-events-none absolute -bottom-40 -left-40 size-[34rem] text-signal/10" viewBox="0 0 200 200" fill="none" aria-hidden>
      {[30, 55, 80, 105].map((r) => (
        <circle key={r} cx="100" cy="100" r={r} stroke="currentColor" strokeWidth="1.2" />
      ))}
    </svg>
  );
}

function DemoCard() {
  const rows = [
    { icon: Wifi, k: 'التصنيف', v: 'ضعف إشارة Wi-Fi' },
    { icon: MapPin, k: 'الموقع', v: 'معمل الحاسب – الدور الثاني' },
    { icon: Activity, k: 'الخدمة المتأثرة', v: 'الإنترنت والمنصة التعليمية' },
    { icon: Clock, k: 'المدة', v: 'منذ ثلاثة أيام' },
  ];
  return (
    <div className="relative animate-rise [animation-delay:120ms]" aria-label="مثال على تحليل بلاغ">
      <div className="rounded-3xl border border-paper/10 bg-paper/[0.04] p-5 backdrop-blur-sm sm:p-6">
        <div className="flex items-center gap-2 text-xs text-paper/50">
          <span className="size-2.5 rounded-full bg-paper/20" /><span className="size-2.5 rounded-full bg-paper/20" /><span className="size-2.5 rounded-full bg-paper/20" />
          <span className="ms-2">مثال حي</span>
        </div>
        <div className="mt-4 rounded-2xl bg-paper/[0.06] p-4 text-[0.95rem] leading-relaxed text-paper/85">
          «الإنترنت ضعيف جدًا في معمل الحاسب بالدور الثاني منذ ثلاثة أيام، ولا نستطيع الدخول إلى المنصة التعليمية أثناء المحاضرات.»
        </div>
        <div className="relative my-4 flex items-center gap-3 overflow-hidden text-xs font-semibold text-signal">
          <SignalIcon className="size-4" />
          <span>تحليل بالذكاء الاصطناعي</span>
          <span className="relative h-px flex-1 bg-signal/20">
            <span className="absolute inset-y-0 w-1/3 bg-signal animate-scan" />
          </span>
        </div>
        <div className="rounded-2xl bg-card p-2 text-ink">
          {rows.map((r) => (
            <div key={r.k} className="flex items-center justify-between gap-4 rounded-xl px-3 py-2.5 odd:bg-paper">
              <span className="inline-flex items-center gap-2 text-sm text-muted"><r.icon className="size-4 text-primary" /> {r.k}</span>
              <span className="text-sm font-semibold">{r.v}</span>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 px-3 py-2.5">
            <span className="text-sm text-muted">مستوى التأثير</span>
            <span className="badge badge-danger">مرتفع</span>
          </div>
        </div>
      </div>
    </div>
  );
}
