"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Card, Empty, ErrorBox, Notice, Skeleton, Topic, bandBar, pct } from "@/components/ui";
import { ANALYZED_KEY, STORE_KEY, parseHandles, request } from "@/lib/client";
import type { TeamsResult } from "@/lib/types";

export default function TeamsPage(): JSX.Element {
  const [data, setData] = useState<TeamsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [empty, setEmpty] = useState(false);

  const load = useCallback(async () => {
    const handles = parseHandles(localStorage.getItem(STORE_KEY) ?? "");
    if (!handles.length || !localStorage.getItem(ANALYZED_KEY)) return setEmpty(true);
    setError(null);
    setData(null);
    try {
      setData(await request<TeamsResult>("/api/teams", { handles }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ غير متوقع.");
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const home = <Link href="/" className="btn-primary inline-block">حلّل النادي أولًا</Link>;
  if (empty) return <Empty title="لم يتم تحليل نادٍ بعد" action={home}>أكمل تحليلًا من الصفحة الرئيسية ثم ارجع هنا لتكوين الفرق.</Empty>;
  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <div className="grid gap-3 lg:grid-cols-5">{[0, 1].map((i) => <Skeleton key={i} className="h-52 lg:col-span-3" />)}</div>;

  return (
    <div className="space-y-6">
      <h1 className="h1">الفرق المقترحة</h1>
      {data.club.usingSnapshot && <Notice>بعض البيانات من نسخة محفوظة.</Notice>}
      {data.teams.length === 0 ? <Empty title="لا توجد فرق" action={home}>نحتاج 3 طلاب على الأقل.</Empty> : data.teams.map((t) => (
        <div key={t.id} className="grid gap-4 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <div className="mb-3 flex items-center justify-between"><h2 className="h2">الفريق {t.id}</h2><span className="label tabular-nums">مجموع {t.total}</span></div>
            <div className="label mb-2 flex justify-between"><span>الطالب</span><span>التصنيف · موضوع التغطية</span></div>
            <ul className="divide-y divide-line">
              {t.members.map((m) => (
                <li key={m.handle} className="flex items-center justify-between gap-2 py-2.5">
                  <Link href={`/student/${m.handle}`} dir="ltr" className="font-semibold text-brand hover:underline">{m.handle}</Link>
                  <span className="flex items-center gap-3"><span className="td text-slate-400">{m.rating ?? "—"}</span><span className="rounded-md bg-ink-700 px-2 py-0.5 text-xs"><Topic name={m.topic} /></span></span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="lg:col-span-2">
            <h3 className="h2 mb-3">تغطية المواضيع</h3>
            <ul className="space-y-3">
              {t.members.map((m) => (
                <li key={m.handle}>
                  <div className="flex justify-between text-xs text-slate-400"><Topic name={m.topic} /><span className="tabular-nums">{m.mastery === null ? "—" : pct(m.mastery)}</span></div>
                  <div className="mt-1 h-1.5 rounded bg-white/10"><div className="h-1.5 rounded" style={{ width: `${Math.max(3, (m.mastery ?? 0) * 100)}%`, background: bandBar(m.mastery ?? 0) }} /></div>
                </li>
              ))}
            </ul>
            <h3 className="h2 mb-1 mt-5">لماذا هذا الفريق؟</h3>
            <p className="text-sm text-slate-300">{t.reason}</p>
          </Card>
        </div>
      ))}
      {data.reserve.length > 0 && <Notice>احتياطي (لا يكمّلون فريقًا): <span dir="ltr">{data.reserve.join(", ")}</span></Notice>}
      <Link href="/" className="btn-primary inline-block">حلّل ناديًا آخر</Link>
    </div>
  );
}
