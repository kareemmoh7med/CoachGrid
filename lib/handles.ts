const HANDLE_RE = /^[A-Za-z0-9_.-]{3,24}$/;

export function cleanHandles(input: unknown): string[] | null {
  if (!Array.isArray(input)) return null;
  const list = [...new Set(input.filter((h): h is string => typeof h === "string").map((h) => h.trim()))];
  if (!list.length || list.length > 30 || !list.every((h) => HANDLE_RE.test(h))) return null;
  return list;
}
export const isHandle = (h: string): boolean => HANDLE_RE.test(h);
