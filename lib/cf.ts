import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildPlan, summarize, weakTopics } from "./analyze";
import type {
  CfInfo, CfProblem, CfRatingChange, CfSubmission, ClubResult, Snapshot, StudentDetail, StudentSummary, UserData,
} from "./types";

const BASE = "https://codeforces.com/api";
const TTL_MS = 10 * 60_000;
const GAP_MS = 2000;
const SNAP_FILES = [path.join(process.cwd(), "data", "snapshot.json"), path.join(os.tmpdir(), "coachgrid-snapshot.json")];

const cache = new Map<string, { t: number; v: unknown }>();
let chain: Promise<unknown> = Promise.resolve();
let lastCall = 0;
let snap: Snapshot | null = null;

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** يضمن طلبًا واحدًا كل ~ثانيتين عبر طابور */
function throttled<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = Math.max(0, lastCall + GAP_MS - Date.now());
    if (wait) await sleep(wait);
    lastCall = Date.now();
    return fn();
  });
  chain = run.catch(() => undefined);
  return run;
}

async function call<T>(method: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams(params).toString();
  const key = `${method}?${qs}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < TTL_MS) return hit.v as T;
  const result = await throttled(async () => {
    const res = await fetch(`${BASE}/${key}`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    const json = (await res.json()) as { status: string; comment?: string; result: T };
    if (json.status !== "OK") throw new Error(json.comment ?? "Codeforces API error");
    return json.result;
  });
  cache.set(key, { t: Date.now(), v: result });
  return result;
}

async function loadSnap(): Promise<Snapshot> {
  if (snap) return snap;
  let best: Snapshot = { savedAt: 0, users: {}, problems: [] };
  for (const f of SNAP_FILES) {
    try {
      const s = JSON.parse(await fs.readFile(f, "utf8")) as Snapshot;
      if (s.savedAt >= best.savedAt) best = s;
    } catch {
      /* الملف غير موجود بعد */
    }
  }
  snap = best;
  return best;
}

async function persist(): Promise<void> {
  if (!snap) return;
  snap.savedAt = Date.now();
  const text = JSON.stringify(snap);
  try {
    await fs.writeFile(SNAP_FILES[0], text);
  } catch {
    try {
      await fs.writeFile(SNAP_FILES[1], text); // نظام ملفات للقراءة فقط (مثل Vercel)
    } catch {
      /* لا يمكن الكتابة؛ نكمل بدون حفظ */
    }
  }
}

const slim = (status: CfSubmission[]): CfSubmission[] =>
  status.slice(0, 3000).map((s) => ({
    creationTimeSeconds: s.creationTimeSeconds,
    verdict: s.verdict,
    problem: { contestId: s.problem.contestId, index: s.problem.index, name: s.problem.name, rating: s.problem.rating, tags: s.problem.tags },
  }));

export async function getClub(handles: string[]): Promise<ClubResult> {
  const s = await loadSnap();
  let live = [...handles];
  const bad: string[] = [];
  const infos = new Map<string, CfInfo>();
  let infoOk = true;
  while (live.length) {
    try {
      const r = await call<CfInfo[]>("user.info", { handles: live.join(";") });
      r.forEach((i) => infos.set(i.handle.toLowerCase(), i));
      break;
    } catch (e) {
      const m = /handle (\S+) not found/i.exec(e instanceof Error ? e.message : "");
      if (!m) { infoOk = false; break; }
      const b = m[1].toLowerCase();
      bad.push(b);
      live = live.filter((h) => h.toLowerCase() !== b);
    }
  }
  const students: StudentSummary[] = [];
  const failed: string[] = [];
  let usingSnapshot = false;
  for (const h of handles) {
    const k = h.toLowerCase();
    const info = infos.get(k);
    if (info && infoOk) {
      try {
        const status = slim(await call<CfSubmission[]>("user.status", { handle: h }));
        s.users[k] = { info, status, rating: s.users[k]?.rating ?? [] };
        students.push(summarize(info, status, "live"));
        continue;
      } catch {
        /* نرجع للـ snapshot */
      }
    }
    const old = s.users[k];
    if (old) {
      students.push(summarize(old.info, old.status, "snapshot"));
      usingSnapshot = true;
    } else if (!bad.includes(k)) failed.push(h);
  }
  await persist();
  return { students, invalid: bad.filter((b) => !s.users[b]), failed, usingSnapshot, updatedAt: s.savedAt };
}

async function getProblems(s: Snapshot): Promise<CfProblem[]> {
  try {
    const r = await call<{ problems: CfProblem[]; problemStatistics: { contestId: number; index: string; solvedCount: number }[] }>(
      "problemset.problems", {},
    );
    const counts = new Map(r.problemStatistics.map((p) => [`${p.contestId}${p.index}`, p.solvedCount]));
    const all = r.problems.map((p) => ({ ...p, solvedCount: counts.get(`${p.contestId}${p.index}`) }));
    s.problems = all.filter((p) => p.rating !== undefined).sort((a, b) => (b.solvedCount ?? 0) - (a.solvedCount ?? 0)).slice(0, 1500);
    return all;
  } catch {
    return s.problems;
  }
}

export async function getStudent(handle: string): Promise<StudentDetail> {
  const s = await loadSnap();
  const k = handle.toLowerCase();
  const old = s.users[k];
  let data: UserData;
  let source: "live" | "snapshot" = "live";
  try {
    const [info] = await call<CfInfo[]>("user.info", { handles: handle });
    const status = slim(await call<CfSubmission[]>("user.status", { handle }));
    const rating = await call<CfRatingChange[]>("user.rating", { handle });
    data = { info, status, rating };
    s.users[k] = data;
  } catch (e) {
    if (!old) throw new Error(/not found/i.test(e instanceof Error ? e.message : "") ? "NOT_FOUND" : "UNAVAILABLE");
    data = old;
    source = "snapshot";
  }
  const problems = await getProblems(s);
  const summary = summarize(data.info, data.status, source);
  const since = Math.floor(Date.now() / 1000) - 183 * 86400;
  const history = data.rating
    .filter((r) => r.ratingUpdateTimeSeconds >= since)
    .map((r) => ({ t: r.ratingUpdateTimeSeconds, rating: r.newRating, contest: r.contestName }));
  const weak3 = weakTopics(summary.topics, 3);
  const plan = buildPlan(summary.rating, data.status, problems, summary.weak.map((w) => w.topic));
  await persist();
  return { summary, weak3, history, plan, source };
}
