export const STORE_KEY = "coachgrid:handles";
export const SAMPLE_HANDLES = [
  "sample_adel", "sample_basma", "sample_cairo_dev", "sample_dina", "sample_essam", "sample_farida",
  "sample_gamal", "sample_hana", "sample_islam", "sample_jana", "sample_karim", "sample_laila",
];

export function parseHandles(raw: string): string[] {
  const list = raw.split(/[\s,;،]+/).map((h) => h.trim()).filter(Boolean);
  return [...new Set(list)].slice(0, 30);
}

export async function request<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, body === undefined ? undefined : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.");
  }
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error ?? "حدث خطأ غير متوقع.");
  return json;
}

export const ANALYZED_KEY = "coachgrid:analyzed";
export const CANONICAL_TOPICS = [
  "math", "greedy", "dp", "graphs", "implementation", "data structures", "constructive algorithms", "brute force",
  "binary search", "trees", "dfs and similar", "strings", "two pointers", "number theory", "shortest paths", "sortings",
  "interactive", "*special",
];
