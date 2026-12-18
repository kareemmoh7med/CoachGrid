"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, Empty, ErrorBox, Notice, Skeleton, Stat, Topic, bandBg, pct } from "@/components/ui";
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

  if (error) return <div className="space-y-4"><ErrorBox message={error} onRetry={load} /><Link href="/" className="text-brand">→ العودة للرئيسية</Link></div>;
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
        <h1 className="h1" dir="ltr">{s.handle}</h1>
        <Link href="/" className="text-sm text-brand">→ الرئيسية</Link>
      </div>
      {data.source === "snapshot" && <Notice>البيانات من نسخة محفوظة لأن Codeforces غير متاح حاليًا.</Notice>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="التصنيف الحالي" value={s.rating ?? "—"} />
        <Stat label="أعلى تصنيف" value={s.maxRating ?? "—"} />
        <Stat label="مسائل محلولة" value={s.solved} />
        <Stat label="آخر 30 يوم" value={s.solved30} />
      </div>

      <Card>
        <h2 className="h2 mb-3">تطور التصنيف (آخر 6 شهور)</h2>
        {history.length === 0 ? (
          <Empty title="لا مسابقات في آخر 6 شهور">لا توجد بيانات تصنيف لرسمها.</Empty>
        ) : (
          <div dir="ltr" className="h-[220px] w-full sm:h-64">
            <ResponsiveContainer>
              <AreaChart data={history.map((h) => ({ label: fmt(h.t), rating: h.rating, contest: h.contest }))} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#34D399" stopOpacity={0.25} />
                    <stop offset="1" stopColor="#34D399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} padding={{ left: 12, right: 12 }} />
                <YAxis orientation="right" domain={["auto", "auto"]} stroke="#64748B" fontSize={11} width={40} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ stroke: "rgba(255,255,255,0.15)" }}
                  content={({ active, payload }) => active && payload?.length ? (
                    <div dir="rtl" className="rounded-[10px] border border-line bg-ink-800 px-3 py-2 text-[13px]">
                      <div className="text-slate-400">{String(payload[0].payload.contest)}</div>
                      <div className="font-semibold tabular-nums">التصنيف: {String(payload[0].value)}</div>
                    </div>
                  ) : null}
                />
                <Area type="monotone" dataKey="rating" stroke="#34D399" strokeWidth={2} fill="url(#rg)" dot={{ r: 3, fill: "#34D399" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div>
        <h2 className="h2 mb-3">أضعف 3 مواضيع</h2>
        {weak3.length === 0 ? <Empty title="لا توجد محاولات كافية" /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {weak3.map((w) => (
              <Card key={w.topic}>
                <div className="font-semibold"><Topic name={w.topic} /></div>
                <div className="mt-2 inline-block rounded px-2 py-0.5 text-sm tabular-nums" style={{ background: bandBg(w.mastery) }}>إتقان {pct(w.mastery)}</div>
                <div className="mt-2 text-xs text-slate-400">{w.solved} محلولة من {w.attempts} محاولة • {w.failed} فاشلة</div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Card>
        <h2 className="h2 mb-3">المحاولات الفاشلة لكل موضوع</h2>
        {byFailed.length === 0 ? <Empty title="لا توجد محاولات" /> : (
          <ul className="space-y-2">
            {byFailed.map((t) => (
              <li key={t.topic} className="flex items-center gap-3 text-[13px]">
                <span className="w-36 shrink-0 truncate text-slate-400 sm:w-48"><Topic name={t.topic} /></span>
                <span className="h-2 rounded-sm" style={{ width: `${Math.max(2, (t.failed / maxFailed) * 70)}%`, background: "rgba(239,68,68,0.7)" }} />
                <span className="tabular-nums">{t.failed}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div>
        <h2 className="h2 mb-1">خطة الأسبوع</h2>
        <p className="mb-3 text-xs text-slate-400">5 مسائل من Codeforces على أضعف موضوعين وبتصنيف قريب من مستواه.</p>
        {plan.length === 0 ? <Empty title="تعذّر بناء الخطة">لا توجد بيانات مسائل متاحة حاليًا.</Empty> : (
          <ol className="space-y-2">
            {plan.map((p, i) => (
              <li key={`${p.problem.contestId}${p.problem.index}`}>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="card flex flex-col gap-2 p-4 hover:border-brand sm:flex-row sm:items-center sm:gap-4">
                  <span className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-700 font-bold">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block font-semibold" dir="ltr">{p.problem.contestId}{p.problem.index} — {p.problem.name}</span>
                      <span className="text-xs text-slate-400"><Topic name={p.topic} /> · {p.problem.rating ?? "غير محدد"}{p.kind === "upsolve" ? " · محاولة سابقة لم تُحل" : ""}</span>
                    </span>
                  </span>
                  <span className="btn-ghost w-full text-center sm:w-auto">افتح المسألة ↗</span>
                </a>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
