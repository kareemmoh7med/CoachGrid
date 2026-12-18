"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BAND_BGS, Card, Empty, ErrorBox, Meter, Notice, Scroller, Skeleton, StaleIcon, Topic, ago, bandBg, daysSince, pct } from "@/components/ui";
import { ANALYZED_KEY, CANONICAL_TOPICS, SAMPLE_HANDLES, STORE_KEY, parseHandles, request } from "@/lib/client";
import type { ClubResult } from "@/lib/types";

type View = { status: "idle" | "loading" | "error" | "done"; data?: ClubResult; error?: string };
type Sort = "name" | "rating" | "weak";
const SORTS: { id: Sort; label: string }[] = [{ id: "name", label: "الاسم" }, { id: "rating", label: "التصنيف" }, { id: "weak", label: "أضعف موضوع" }];

export default function HomePage(): JSX.Element {
  const [raw, setRaw] = useState("");
  const [view, setView] = useState<View>({ status: "idle" });
  const [editing, setEditing] = useState(false);
  const [sortBy, setSortBy] = useState<Sort>("name");

  useEffect(() => {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) setRaw(saved);
  }, []);

  async function analyze(list?: string[]): Promise<void> {
    const handles = list ?? parseHandles(raw);
    if (!handles.length) return setView({ status: "error", error: "ألصق handle واحدًا على الأقل (سطر لكل handle أو مفصولة بفواصل)." });
    setView({ status: "loading" });
    setEditing(false);
    try {
      const data = await request<ClubResult>("/api/club", { handles });
      localStorage.setItem(STORE_KEY, handles.join("\n"));
      localStorage.setItem(ANALYZED_KEY, String(Date.now()));
      setView({ status: "done", data });
    } catch (e) {
      setView({ status: "error", error: e instanceof Error ? e.message : "حدث خطأ غير متوقع." });
    }
  }
  function useSample(): void {
    setRaw(SAMPLE_HANDLES.join("\n"));
    void analyze(SAMPLE_HANDLES);
  }

  const data = view.data;
  const showForm = view.status !== "done" || editing;

  const columns = useMemo(() => {
    const total = new Map<string, number>();
    data?.students.forEach((s) => s.topics.forEach((t) => total.set(t.topic, (total.get(t.topic) ?? 0) + t.attempts)));
    const known = CANONICAL_TOPICS.filter((t) => total.has(t));
    const extra = [...total].filter(([t]) => !CANONICAL_TOPICS.includes(t)).sort((a, b) => b[1] - a[1]).map(([t]) => t);
    return [...known, ...extra].slice(0, 16);
  }, [data]);

  const rows = useMemo(() => {
    const l = [...(data?.students ?? [])];
    if (sortBy === "name") l.sort((a, b) => a.handle.localeCompare(b.handle));
    else if (sortBy === "rating") l.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    else l.sort((a, b) => (a.weak[0]?.mastery ?? 1) - (b.weak[0]?.mastery ?? 1));
    return l;
  }, [data, sortBy]);

  const rated = data?.students.filter((s) => s.rating !== null) ?? [];
  const avg = rated.length ? Math.round(rated.reduce((a, s) => a + (s.rating ?? 0), 0) / rated.length) : 0;
  const time = data ? new Date(data.updatedAt).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" }) : "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">حلّل ناديك في دقيقة</h1>
        <p className="mt-2 text-slate-400">ألصق handles الطلبة على Codeforces — بدون حسابات أو تسجيل دخول.</p>
      </div>

      {view.status === "done" && data && !editing && (
        <Card className="flex flex-wrap items-center justify-between gap-3 py-3">
          <span>{data.students.length} طالبًا · آخر تحديث {time}</span>
          <button onClick={() => setEditing(true)} className="text-sm text-brand hover:underline">تعديل القائمة</button>
        </Card>
      )}

      {showForm && (
        <Card>
          <textarea
            dir="ltr"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={5}
            placeholder={"tourist\nPetr\num_nik"}
            className="w-full rounded-[10px] border border-line bg-ink-700 p-3 font-mono text-sm outline-none focus:border-brand"
          />
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button onClick={() => void analyze()} disabled={view.status === "loading"} className="btn-primary w-full sm:w-auto">
              {view.status === "loading" ? "جارٍ التحليل..." : "حلّل النادي"}
            </button>
            <button onClick={useSample} disabled={view.status === "loading"} className="btn-ghost w-full sm:w-auto">جرّب بيانات العيّنة</button>
          </div>
        </Card>
      )}

      {view.status === "loading" && (
        <div className="space-y-4" aria-busy="true">
          <Card className="grid h-[104px] grid-cols-3 gap-6">{[0, 1, 2].map((i) => <div key={i} className="space-y-3"><Skeleton className="h-3 w-2/5" /><Skeleton className="h-8 w-16" /></div>)}</Card>
          <Skeleton className="h-[520px]" />
          <p className="text-center text-sm text-slate-400">نجلب البيانات بمعدل طلب كل ثانيتين لتفادي حدود Codeforces، قد يستغرق الأمر دقيقة.</p>
        </div>
      )}
      {view.status === "error" && <ErrorBox message={view.error ?? "حدث خطأ."} onRetry={() => void analyze()} />}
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
              <Card className="grid grid-cols-3 px-0 py-5 [&>*+*]:border-s [&>*+*]:border-line">
                {[["عدد الطلاب", data.students.length], ["متوسط التصنيف", avg || "—"], ["محلولة آخر 30 يومًا", data.students.reduce((a, s) => a + s.solved30, 0)]].map(([l, v]) => (
                  <div key={l} className="px-4 sm:px-6"><div className="label">{l}</div><div className="kpi mt-2">{v}</div></div>
                ))}
              </Card>

              <Card className="p-0">
                <Scroller>
                  <table className="w-full min-w-[760px] text-right">
                    <thead className="bg-ink-700">
                      <tr>{["الطالب", "التصنيف", "الأعلى", "محلولة", "آخر نشاط", "أضعف موضوعين"].map((h) => <th key={h} className="label px-4 py-3 text-right">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {data.students.map((s) => {
                        const d = daysSince(s.lastActive);
                        const stale = d !== null && d > 14;
                        return (
                          <tr key={s.handle} className="h-11 border-t border-line odd:bg-white/[0.02] hover:bg-white/[0.04]">
                            <td className="td px-4 font-semibold"><Link href={`/student/${s.handle}`} dir="ltr" className="text-brand hover:underline">{s.handle}</Link></td>
                            <td className="td px-4">{s.rating ?? "—"}</td>
                            <td className="td px-4">{s.maxRating ?? "—"}</td>
                            <td className="td px-4">{s.solved}</td>
                            <td className="td px-4">
                              {d === null ? "—" : <span className={stale ? "text-amber-300" : ""}>{stale && <StaleIcon days={d} />} {ago(d)}</span>}
                            </td>
                            <td className="px-4 py-2"><div className="flex gap-4">{s.weak.length === 0 ? "—" : s.weak.map((w) => <Meter key={w.topic} name={w.topic} m={w.mastery} />)}</div></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </Scroller>
              </Card>

              <Card className="p-0">
                <div className="flex flex-wrap items-end justify-between gap-3 p-5 pb-3">
                  <div>
                    <h2 className="h2">خريطة الإتقان</h2>
                    <div className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                      <span>أقل إتقان</span>
                      {BAND_BGS.map((c, i) => <span key={c} className="h-3 w-6 border border-line" style={{ background: c }} title={`${i * 20}%–${i * 20 + 20}%`} />)}
                      <span>أعلى إتقان</span>
                      <span className="ms-2 tabular-nums">0% … 100%</span>
                    </div>
                  </div>
                  <div className="flex gap-1" role="group" aria-label="ترتيب">
                    {SORTS.map((o) => (
                      <button key={o.id} onClick={() => setSortBy(o.id)} className={`rounded-md px-3 py-1 text-xs ${sortBy === o.id ? "bg-brand text-ink-900" : "bg-ink-700 text-slate-300"}`}>{o.label}</button>
                    ))}
                  </div>
                </div>
                <Scroller>
                  <table className="w-full border-collapse" style={{ tableLayout: "fixed", minWidth: 160 + columns.length * 68 }}>
                    <colgroup><col style={{ width: 160 }} />{columns.map((c) => <col key={c} />)}</colgroup>
                    <thead>
                      <tr>
                        <th className="label sticky right-0 z-10 border border-line bg-ink-700 px-3 py-2 text-right">الطالب</th>
                        {columns.map((c) => <th key={c} className="border border-line bg-ink-700 px-1 py-2 text-center text-[11px] font-medium leading-tight text-slate-400" dir="ltr">{c}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((s) => (
                        <tr key={s.handle}>
                          <td className="sticky right-0 z-10 truncate border border-line bg-ink-800 px-3 text-[13px] font-semibold" dir="ltr" style={{ height: 36 }}>{s.handle}</td>
                          {columns.map((c) => {
                            const t = s.topics.find((x) => x.topic === c);
                            return (
                              <td key={c} className="border border-line text-center text-xs font-semibold tabular-nums" style={{ height: 36, background: t ? bandBg(t.mastery) : undefined }} title={t ? `${t.solved} محلولة من ${t.attempts} محاولة` : "لا محاولات"}>
                                {t ? pct(t.mastery) : "—"}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Scroller>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
