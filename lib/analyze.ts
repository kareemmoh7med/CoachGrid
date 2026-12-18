import type { CfInfo, CfProblem, CfSubmission, PlanItem, Source, StudentSummary, Team, TopicStat } from "./types";

const DAY = 86400;
export const pkey = (p: { contestId?: number; index: string }): string => `${p.contestId ?? 0}${p.index}`;
export const problemUrl = (p: { contestId?: number; index: string }): string =>
  `https://codeforces.com/problemset/problem/${p.contestId ?? 0}/${p.index}`;
const nowSec = (): number => Math.floor(Date.now() / 1000);

/** نسبة الإتقان = المسائل المختلفة المحلولة في الموضوع ÷ إجمالي المحاولات فيه */
export function topicStats(status: CfSubmission[]): TopicStat[] {
  const m = new Map<string, { a: number; f: number; s: Set<string> }>();
  for (const sub of status) {
    if (!sub.verdict || sub.verdict === "TESTING") continue;
    const k = pkey(sub.problem);
    for (const t of sub.problem.tags) {
      const e = m.get(t) ?? { a: 0, f: 0, s: new Set<string>() };
      e.a += 1;
      if (sub.verdict === "OK") e.s.add(k);
      else e.f += 1;
      m.set(t, e);
    }
  }
  return [...m].map(([topic, e]) => ({ topic, attempts: e.a, failed: e.f, solved: e.s.size, mastery: e.s.size / e.a }));
}

export function weakTopics(stats: TopicStat[], n: number): TopicStat[] {
  const solid = stats.filter((s) => s.attempts >= 3);
  const pool = solid.length >= n ? solid : stats;
  return [...pool].sort((a, b) => a.mastery - b.mastery || b.attempts - a.attempts).slice(0, n);
}

export function summarize(info: CfInfo, status: CfSubmission[], source: Source): StudentSummary {
  const ok = status.filter((s) => s.verdict === "OK");
  const since = nowSec() - 30 * DAY;
  const topics = topicStats(status);
  return {
    handle: info.handle,
    rating: info.rating ?? null,
    maxRating: info.maxRating ?? null,
    solved: new Set(ok.map((s) => pkey(s.problem))).size,
    solved30: new Set(ok.filter((s) => s.creationTimeSeconds >= since).map((s) => pkey(s.problem))).size,
    lastActive: status.reduce<number | null>((a, s) => (a === null || s.creationTimeSeconds > a ? s.creationTimeSeconds : a), null),
    topics,
    weak: weakTopics(topics, 2),
    source,
  };
}

/** خطة 5 مسائل: الأولى upsolve لمسألة فشل فيها، والباقي على أضعف موضوعين بتصنيف +100/+200/+300 */
export function buildPlan(rating: number | null, status: CfSubmission[], problems: CfProblem[], weak: string[]): PlanItem[] {
  const base = Math.round((rating ?? 800) / 100) * 100;
  const solved = new Set(status.filter((s) => s.verdict === "OK").map((s) => pkey(s.problem)));
  const used = new Set<string>();
  const plan: PlanItem[] = [];

  const failed = status
    .filter((s) => s.verdict && s.verdict !== "OK" && s.verdict !== "TESTING" && !solved.has(pkey(s.problem)))
    .sort((a, b) => b.creationTimeSeconds - a.creationTimeSeconds);
  const up = failed.find((s) => s.problem.tags.some((t) => weak.includes(t))) ?? failed[0];
  if (up) {
    const topic = up.problem.tags.find((t) => weak.includes(t)) ?? up.problem.tags[0] ?? "عام";
    used.add(pkey(up.problem));
    plan.push({ problem: up.problem, url: problemUrl(up.problem), kind: "upsolve", topic });
  }

  const offsets = [100, 200, 300, 200, 100];
  for (let i = 0; plan.length < 5 && i < 12; i++) {
    const topic = weak.length ? weak[i % weak.length] : "";
    const target = base + offsets[i % offsets.length];
    const pick = problems
      .filter((p) => p.rating !== undefined && (!topic || p.tags.includes(topic)) && !solved.has(pkey(p)) && !used.has(pkey(p)))
      .sort((a, b) => Math.abs((a.rating ?? 0) - target) - Math.abs((b.rating ?? 0) - target) || (b.solvedCount ?? 0) - (a.solvedCount ?? 0))[0];
    if (!pick) continue;
    used.add(pkey(pick));
    plan.push({ problem: pick, url: problemUrl(pick), kind: "new", topic: topic || pick.tags[0] || "عام" });
  }
  return plan;
}

interface Cover { topics: string[]; distinct: number; score: number }

function strongTopics(s: StudentSummary): { topic: string; mastery: number }[] {
  const score = (t: TopicStat): number => t.solved / (t.attempts + 2); // تنعيم لتجنب الثقة في عيّنات صغيرة
  const base = [...s.topics].filter((t) => t.attempts >= 3);
  const top = [...(base.length ? base : s.topics)].sort((a, b) => score(b) - score(a)).slice(0, 4);
  return top.length ? top : [{ topic: "", mastery: 0 }];
}

/** أفضل توزيع لمواضيع مختلفة على أعضاء الفريق (كل عضو بأقوى 4 مواضيع عنده) */
function cover(members: StudentSummary[]): Cover {
  const opts = members.map(strongTopics);
  let best: Cover = { topics: members.map(() => ""), distinct: -1, score: -1 };
  const go = (i: number, pick: string[], sc: number): void => {
    if (i === opts.length) {
      const d = new Set(pick.filter(Boolean)).size;
      if (d > best.distinct || (d === best.distinct && sc > best.score)) best = { topics: [...pick], distinct: d, score: sc };
      return;
    }
    for (const o of opts[i]) go(i + 1, [...pick, o.topic], sc + o.mastery);
  };
  go(0, [], 0);
  return best;
}

const totalOf = (g: StudentSummary[]): number => g.reduce((a, m) => a + (m.rating ?? 0), 0);

function cost(groups: StudentSummary[][]): number {
  const totals = groups.map(totalOf);
  return (
    (Math.max(...totals) - Math.min(...totals)) / 10 +
    groups.reduce((a, g) => {
      const c = cover(g);
      return a + (3 - c.distinct) * 50 - c.score * 5;
    }, 0)
  );
}

export function buildTeams(all: StudentSummary[]): { teams: Team[]; reserve: string[] } {
  const sorted = [...all].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const k = Math.floor(sorted.length / 3);
  const reserve = sorted.slice(k * 3).map((s) => s.handle);
  if (k === 0) return { teams: [], reserve };
  const pool = sorted.slice(0, k * 3);
  // توزيع "ثعباني" لتقريب مجاميع التصنيف، ثم تحسين بالتبديل
  const groups: StudentSummary[][] = Array.from({ length: k }, (_, j) => [pool[j], pool[2 * k - 1 - j], pool[2 * k + j]]);
  let cur = cost(groups);
  for (let pass = 0; pass < 10; pass++) {
    let improved = false;
    for (let a = 0; a < k; a++)
      for (let b = a + 1; b < k; b++)
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) {
            [groups[a][i], groups[b][j]] = [groups[b][j], groups[a][i]];
            const c = cost(groups);
            if (c < cur - 1e-9) { cur = c; improved = true; }
            else [groups[a][i], groups[b][j]] = [groups[b][j], groups[a][i]];
          }
    if (!improved) break;
  }
  const avg = Math.round(groups.reduce((a, g) => a + totalOf(g), 0) / k);
  const teams = groups.map((g, idx): Team => {
    const cv = cover(g);
    const total = totalOf(g);
    const diff = total - avg;
    const members = g
      .map((m, i) => ({ handle: m.handle, rating: m.rating, topic: cv.topics[i] || "غير محدد", mastery: m.topics.find((t) => t.topic === cv.topics[i])?.mastery ?? null }))
      .sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0));
    const scored = members.filter((m) => m.mastery !== null).sort((x, y) => (y.mastery ?? 0) - (x.mastery ?? 0));
    const best = scored[0];
    const worst = scored[scored.length - 1];
    const p = (m: number | null): number => Math.round((m ?? 0) * 100);
    const insight = best ? `أقوى تغطية: ${best.topic} (${p(best.mastery)}%) · أضعف: ${worst.topic} (${p(worst.mastery)}%).` : "لا توجد بيانات كافية لتحديد التغطية.";
    const balance = k > 1 ? ` مجموع التصنيف ${total}، ${diff === 0 ? "مطابق لمتوسط الفرق" : `${diff > 0 ? "+" : ""}${diff} عن متوسط الفرق (${avg})`}.` : "";
    return { id: idx + 1, members, total, reason: `${insight}${balance}` };
  });
  return { teams, reserve };
}
