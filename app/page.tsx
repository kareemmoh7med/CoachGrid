"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Card, Empty, ErrorBox, Notice, Skeleton, Stat, Topic, daysSince, masteryColor, pct } from "@/components/ui";
import { SAMPLE_HANDLES, STORE_KEY, parseHandles, request } from "@/lib/client";
import type { ClubResult } from "@/lib/types";

type View = { status: "idle" | "loading" | "error" | "done"; data?: ClubResult; error?: string };

export default function HomePage(): JSX.Element {
  const [raw, setRaw] = useState("");
  const [view, setView] = useState<View>({ status: "idle" });

  useEffect(() => {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) setRaw(saved);
  }, []);

  async function analyze(): Promise<void> {
    const handles = parseHandles(raw);
    if (!handles.length) return setView({ status: "error", error: "ألصق handle واحدًا على الأقل (سطر لكل handle أو مفصولة بفواصل)." });
    localStorage.setItem(STORE_KEY, handles.join("\n"));
    setView({ status: "loading" });
    try {
      setView({ status: "done", data: await request<ClubResult>("/api/club", { handles }) });
    } catch (e) {
      setView({ status: "error", error: e instanceof Error ? e.message : "حدث خطأ غير متوقع." });
    }
  }

  const data = view.data;
  const columns = useMemo(() => {
    const total = new Map<string, number>();
    data?.students.forEach((s) => s.topics.forEach((t) => total.set(t.topic, (total.get(t.topic) ?? 0) + t.attempts)));
    return [...total].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([t]) => t);
  }, [data]);

  const rated = data?.students.filter((s) => s.rating !== null) ?? [];
  const avg = rated.length ? Math.round(rated.reduce((a, s) => a + (s.rating ?? 0), 0) / rated.length) : 0;

  return (
    <div className="space-y-6">
      <Card>
        <h1 className="text-xl font-bold sm:text-2xl">حلّل ناديك في دقيقة</h1>
        <p className="mt-1 text-sm text-slate-400">ألصق handles الطلبة على Codeforces — بدون حسابات أو تسجيل دخول.</p>
        <textarea
          dir="ltr"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          rows={5}
          placeholder={"tourist\nPetr\num_nik"}
          className="mt-3 w-full rounded-lg border border-ink-700 bg-ink-950 p-3 font-mono text-sm outline-none focus:border-brand"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={analyze} disabled={view.status === "loading"} className="rounded-lg bg-brand px-5 py-2 font-bold text-ink-950 disabled:opacity-50">
            {view.status === "loading" ? "جارٍ التحليل..." : "حلّل النادي"}
          </button>
          <button onClick={() => setRaw(SAMPLE_HANDLES.join("\n"))} className="rounded-lg border border-ink-700 px-4 py-2 text-sm text-slate-300 hover:border-brand">
            جرّب بيانات العيّنة
          </button>
        </div>
      </Card>

      {view.status === "loading" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>
          <Skeleton className="h-64" />
          <p className="text-center text-sm text-slate-400">نجلب البيانات بمعدل طلب كل ثانيتين لتفادي حدود Codeforces، قد يستغرق الأمر دقيقة.</p>
        </div>
      )}
      {view.status === "error" && <ErrorBox message={view.error ?? "حدث خطأ."} onRetry={analyze} />}
      {view.status === "idle" && <Empty title="لم يتم التحليل بعد">ألصق الـ handles واضغط «حلّل النادي».</Empty>}

      {data && view.status === "done" && (
        <>
          {data.usingSnapshot && <Notice>بعض البيانات من نسخة محفوظة (Codeforces غير متاح أو الـ handle من العيّنة).</Notice>}
          {data.invalid.length > 0 && <Notice>handles غير موجودة: <span dir="ltr">{data.invalid.join(", ")}</span></Notice>}
          {data.failed.length > 0 && <Notice>تعذّر جلب: <span dir="ltr">{data.failed.join(", ")}</span></Notice>}
          {data.students.length === 0 ? (
            <Empty title="لا توجد نتائج">تأكد من صحة الـ handles وحاول مرة أخرى.</Empty>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Stat label="عدد الطلاب" value={data.students.length} />
                <Stat label="متوسط التصنيف" value={avg || "—"} />
                <Stat label="مسائل محلولة آخر 30 يوم" value={data.students.reduce((a, s) => a + s.solved30, 0)} />
              </div>
              <Card className="overflow-x-auto p-0">
                <table className="w-full min-w-[720px] text-sm">
                  <thead className="bg-ink-950/60 text-xs text-slate-400">
                    <tr>{["الطالب", "التصنيف", "الأعلى", "محلولة", "آخر نشاط", "أضعف موضوعين"].map((h) => <th key={h} className="px-3 py-2 text-right font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {data.students.map((s) => {
                      const d = daysSince(s.lastActive);
                      const stale = d !== null && d > 14;
                      return (
                        <tr key={s.handle} className="border-t border-ink-700">
                          <td className="px-3 py-2 font-semibold"><Link href={`/student/${s.handle}`} dir="ltr" className="text-brand hover:underline">{s.handle}</Link></td>
                          <td className="px-3 py-2 tabular-nums">{s.rating ?? "—"}</td>
                          <td className="px-3 py-2 tabular-nums">{s.maxRating ?? "—"}</td>
                          <td className="px-3 py-2 tabular-nums">{s.solved}</td>
                          <td className="px-3 py-2">
                            {d === null ? "—" : <span className={stale ? "rounded bg-amber-500/20 px-2 py-0.5 text-amber-300" : ""}>{d === 0 ? "اليوم" : `قبل ${d} يوم`}{stale ? " ⚠" : ""}</span>}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex flex-wrap gap-1">
                              {s.weak.length === 0 ? "—" : s.weak.map((w) => (
                                <span key={w.topic} className="rounded px-2 py-0.5 text-xs" style={{ background: masteryColor(w.mastery) }}><Topic name={w.topic} /> {pct(w.mastery)}</span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>
              <Card className="overflow-x-auto">
                <h2 className="mb-3 font-bold">خريطة الإتقان</h2>
                <table className="min-w-full border-separate border-spacing-1 text-xs">
                  <thead>
                    <tr>
                      <th className="sticky right-0 bg-ink-800 px-2 text-right">الطالب</th>
                      {columns.map((c) => <th key={c} className="px-1 font-medium text-slate-400"><span className="inline-block max-w-[84px] truncate" dir="ltr" title={c}>{c}</span></th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {data.students.map((s) => (
                      <tr key={s.handle}>
                        <td className="sticky right-0 bg-ink-800 px-2 font-semibold" dir="ltr">{s.handle}</td>
                        {columns.map((c) => {
                          const t = s.topics.find((x) => x.topic === c);
                          return (
                            <td key={c} className="rounded px-2 py-1.5 text-center tabular-nums" style={{ background: t ? masteryColor(t.mastery) : "#16213a" }} title={t ? `${t.solved} محلولة من ${t.attempts} محاولة` : "لا محاولات"}>
                              {t ? pct(t.mastery) : "·"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
