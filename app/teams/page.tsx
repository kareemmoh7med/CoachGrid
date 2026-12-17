"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Card, Empty, ErrorBox, Notice, Skeleton, Topic } from "@/components/ui";
import { STORE_KEY, parseHandles, request } from "@/lib/client";
import type { TeamsResult } from "@/lib/types";

export default function TeamsPage(): JSX.Element {
  const [data, setData] = useState<TeamsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [empty, setEmpty] = useState(false);

  const load = useCallback(async () => {
    const handles = parseHandles(localStorage.getItem(STORE_KEY) ?? "");
    if (!handles.length) return setEmpty(true);
    setError(null);
    setData(null);
    try {
      setData(await request<TeamsResult>("/api/teams", { handles }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ غير متوقع.");
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (empty) return <Empty title="لا توجد handles بعد">حلّل النادي أولًا من <Link href="/" className="text-brand">الصفحة الرئيسية</Link> ثم ارجع هنا.</Empty>;
  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <div className="grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-44" />)}</div>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">الفرق المقترحة</h1>
      {data.club.usingSnapshot && <Notice>بعض البيانات من نسخة محفوظة.</Notice>}
      {data.teams.length === 0 ? <Empty title="لا توجد فرق">نحتاج 3 طلاب على الأقل.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.teams.map((t) => (
            <Card key={t.id}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-bold">الفريق {t.id}</h2>
                <span className="text-sm tabular-nums text-slate-400">مجموع {t.total}</span>
              </div>
              <ul className="space-y-2">
                {t.members.map((m) => (
                  <li key={m.handle} className="flex items-center justify-between gap-2 text-sm">
                    <Link href={`/student/${m.handle}`} dir="ltr" className="font-semibold text-brand hover:underline">{m.handle}</Link>
                    <span className="tabular-nums text-slate-400">{m.rating ?? "—"}</span>
                    <span className="rounded bg-ink-700 px-2 py-0.5 text-xs"><Topic name={m.topic} /></span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t border-ink-700 pt-3 text-xs text-slate-400">{t.reason}</p>
            </Card>
          ))}
        </div>
      )}
      {data.reserve.length > 0 && <Notice>احتياطي (لا يكمّلون فريقًا): <span dir="ltr">{data.reserve.join(", ")}</span></Notice>}
    </div>
  );
}
