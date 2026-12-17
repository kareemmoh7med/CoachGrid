"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, Empty, ErrorBox, Notice, Skeleton, Stat, Topic, masteryColor, pct } from "@/components/ui";
import { request } from "@/lib/client";
import type { StudentDetail } from "@/lib/types";

const fmt = (t: number): string => new Date(t * 1000).toLocaleDateString("ar-EG-u-nu-latn", { month: "short", day: "numeric" });

export default function StudentPage(): JSX.Element {
  const { handle } = useParams<{ handle: string }>();
  const [data, setData] = useState<StudentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setData(null);
    try {
      setData(await request<StudentDetail>(`/api/student/${encodeURIComponent(handle)}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ غير متوقع.");
    }
  }, [handle]);
  useEffect(() => { void load(); }, [load]);

  if (error) return <div className="space-y-4"><ErrorBox message={error} onRetry={load} /><Link href="/" className="text-brand">← العودة للرئيسية</Link></div>;
  if (!data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
        <Skeleton className="h-64" /><Skeleton className="h-64" />
      </div>
    );
  }

  const { summary: s, weak3, history, plan } = data;
  const byFailed = [...s.topics].sort((a, b) => b.failed - a.failed).slice(0, 10);
  const maxFailed = Math.max(1, ...byFailed.map((t) => t.failed));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold" dir="ltr">{s.handle}</h1>
        <Link href="/" className="text-sm text-brand">← الرئيسية</Link>
      </div>
      {data.source === "snapshot" && <Notice>البيانات من نسخة محفوظة لأن Codeforces غير متاح حاليًا.</Notice>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="التصنيف الحالي" value={s.rating ?? "—"} />
        <Stat label="أعلى تصنيف" value={s.maxRating ?? "—"} />
        <Stat label="مسائل محلولة" value={s.solved} />
        <Stat label="آخر 30 يوم" value={s.solved30} />
      </div>

      <Card>
        <h2 className="mb-3 font-bold">تطور التصنيف (آخر 6 شهور)</h2>
        {history.length === 0 ? (
          <Empty title="لا مسابقات في آخر 6 شهور">لا توجد بيانات تصنيف لرسمها.</Empty>
        ) : (
          <div dir="ltr" className="h-64 w-full">
            <ResponsiveContainer>
              <LineChart data={history.map((h) => ({ label: fmt(h.t), rating: h.rating, contest: h.contest }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#1b2a47" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={["auto", "auto"]} stroke="#94a3b8" fontSize={12} width={44} />
                <Tooltip contentStyle={{ background: "#111b30", border: "1px solid #1b2a47", borderRadius: 8 }} formatter={(v: number) => [v, "التصنيف"]} labelFormatter={(_l, p) => String(p?.[0]?.payload?.contest ?? "")} />
                <Line type="monotone" dataKey="rating" stroke="#34d399" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div>
        <h2 className="mb-3 font-bold">أضعف 3 مواضيع</h2>
        {weak3.length === 0 ? <Empty title="لا توجد محاولات كافية" /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {weak3.map((w) => (
              <Card key={w.topic}>
                <div className="font-semibold"><Topic name={w.topic} /></div>
                <div className="mt-2 inline-block rounded px-2 py-0.5 text-sm tabular-nums" style={{ background: masteryColor(w.mastery) }}>إتقان {pct(w.mastery)}</div>
                <div className="mt-2 text-xs text-slate-400">{w.solved} محلولة من {w.attempts} محاولة • {w.failed} فاشلة</div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Card>
        <h2 className="mb-3 font-bold">المحاولات الفاشلة لكل موضوع</h2>
        {byFailed.length === 0 ? <Empty title="لا توجد محاولات" /> : (
          <ul className="space-y-2">
            {byFailed.map((t) => (
              <li key={t.topic} className="flex items-center gap-3 text-sm">
                <span className="w-36 shrink-0 truncate sm:w-48"><Topic name={t.topic} /></span>
                <div className="h-3 flex-1 rounded bg-ink-700"><div className="h-3 rounded" style={{ width: `${(t.failed / maxFailed) * 100}%`, background: masteryColor(t.mastery) }} /></div>
                <span className="w-8 text-left tabular-nums">{t.failed}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div>
        <h2 className="mb-1 font-bold">خطة الأسبوع</h2>
        <p className="mb-3 text-xs text-slate-400">5 مسائل من Codeforces على أضعف موضوعين وبتصنيف قريب من مستواه.</p>
        {plan.length === 0 ? <Empty title="تعذّر بناء الخطة">لا توجد بيانات مسائل متاحة حاليًا.</Empty> : (
          <ol className="space-y-2">
            {plan.map((p, i) => (
              <li key={`${p.problem.contestId}${p.problem.index}`}>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex flex-wrap items-center gap-3 rounded-xl border border-ink-700 bg-ink-800/80 p-3 hover:border-brand">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-700 font-bold">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold" dir="ltr">{p.problem.contestId}{p.problem.index} — {p.problem.name}</span>
                    <span className="text-xs text-slate-400">الموضوع: <Topic name={p.topic} /> • تصنيف {p.problem.rating ?? "غير محدد"}</span>
                  </span>
                  {p.kind === "upsolve" && <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">Upsolve</span>}
                  <span className="text-xs text-brand">فتح ↗</span>
                </a>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
