import type { ReactNode } from "react";

export const pct = (m: number): string => `${Math.round(m * 100)}%`;
export const daysSince = (t: number | null): number | null => (t === null ? null : Math.floor((Date.now() / 1000 - t) / 86400));
export const ago = (d: number): string => new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" }).format(-d, "day");

const BANDS = [
  { bg: "rgba(239,68,68,0.16)", bar: "#EF4444" },
  { bg: "rgba(245,158,11,0.16)", bar: "#F59E0B" },
  { bg: "rgba(148,163,184,0.10)", bar: "#94A3B8" },
  { bg: "rgba(52,211,153,0.18)", bar: "#2FB887" },
  { bg: "rgba(52,211,153,0.34)", bar: "#34D399" },
];
const bandIdx = (m: number): number => Math.min(4, Math.floor(m * 5));
export const bandBg = (m: number): string => BANDS[bandIdx(m)].bg;
export const bandBar = (m: number): string => BANDS[bandIdx(m)].bar;
export const BAND_BGS = BANDS.map((b) => b.bg);

export function Skeleton({ className = "" }: { className?: string }): JSX.Element {
  return <div className={`animate-pulse rounded-lg bg-ink-700 ${className}`} />;
}
export function Card({ children, className = "" }: { children: ReactNode; className?: string }): JSX.Element {
  return <div className={`card ${className}`}>{children}</div>;
}
export function Stat({ label, value }: { label: string; value: ReactNode }): JSX.Element {
  return (
    <Card>
      <div className="label">{label}</div>
      <div className="kpi mt-2">{value}</div>
    </Card>
  );
}
function Icon({ path }: { path: string }): JSX.Element {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }): JSX.Element {
  return (
    <div role="alert" className="mx-auto flex max-w-[480px] flex-col items-center gap-3 rounded-[14px] border border-red-500/40 bg-red-500/10 p-6 text-center text-red-200">
      <Icon path="M12 9v4m0 4h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <span>{message}</span>
      {onRetry ? <button onClick={onRetry} className="btn-primary">إعادة المحاولة</button> : null}
    </div>
  );
}
export function Notice({ children }: { children: ReactNode }): JSX.Element {
  return <div className="rounded-[10px] border border-amber-500/40 bg-amber-500/10 p-3 text-[13px] text-amber-200">{children}</div>;
}
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }): JSX.Element {
  return (
    <Card className="mx-auto flex max-w-[480px] flex-col items-center gap-2 py-10 text-center">
      <span className="text-slate-500"><Icon path="M3 3h18v18H3zM3 9h18M9 21V9" /></span>
      <div className="h2">{title}</div>
      {children ? <div className="text-sm text-slate-400">{children}</div> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </Card>
  );
}
export function Topic({ name }: { name: string }): JSX.Element {
  return <span dir="ltr" className="inline-block">{name}</span>;
}
export function Meter({ name, m }: { name: string; m: number }): JSX.Element {
  return (
    <div className="w-28">
      <div className="flex justify-between gap-1 text-xs text-slate-400"><Topic name={name} /><span className="tabular-nums">{pct(m)}</span></div>
      <div className="mt-1 h-1 rounded bg-white/10"><div className="h-1 rounded" style={{ width: `${Math.max(3, m * 100)}%`, background: bandBar(m) }} /></div>
    </div>
  );
}
export function StaleIcon({ days }: { days: number }): JSX.Element {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" aria-label="غير نشط" className="inline">
      <title>{`غير نشط منذ ${days} يومًا`}</title>
      <path d="M12 2 1 21h22L12 2zm0 6 1 7h-2l1-7zm0 11a1.2 1.2 0 1 1 0-2.4A1.2 1.2 0 0 1 12 19z" />
    </svg>
  );
}
/** تمرير أفقي مع تلميح على الموبايل */
export function Scroller({ children }: { children: ReactNode }): JSX.Element {
  return (
    <div className="relative">
      <div className="overflow-x-auto">{children}</div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-ink-800 to-transparent sm:hidden" />
      <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-ink-700 px-2 py-0.5 text-[11px] text-slate-300 sm:hidden">اسحب ←</span>
    </div>
  );
}
