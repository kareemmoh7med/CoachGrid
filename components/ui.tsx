import type { ReactNode } from "react";

export const pct = (m: number): string => `${Math.round(m * 100)}%`;
export const masteryColor = (m: number): string => `hsl(${Math.round(Math.min(1, Math.max(0, m)) * 120)} 62% 32%)`;
export const daysSince = (t: number | null): number | null => (t === null ? null : Math.floor((Date.now() / 1000 - t) / 86400));

export function Skeleton({ className = "" }: { className?: string }): JSX.Element {
  return <div className={`animate-pulse rounded-lg bg-ink-700/60 ${className}`} />;
}
export function Card({ children, className = "" }: { children: ReactNode; className?: string }): JSX.Element {
  return <div className={`rounded-xl border border-ink-700 bg-ink-800/80 p-4 shadow-lg shadow-black/20 ${className}`}>{children}</div>;
}
export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }): JSX.Element {
  return (
    <Card>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">{value}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </Card>
  );
}
export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }): JSX.Element {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-200">
      <span>{message}</span>
      {onRetry ? <button onClick={onRetry} className="rounded-lg bg-red-500/20 px-3 py-1 text-sm hover:bg-red-500/30">إعادة المحاولة</button> : null}
    </div>
  );
}
export function Notice({ children }: { children: ReactNode }): JSX.Element {
  return <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">{children}</div>;
}
export function Empty({ title, children }: { title: string; children?: ReactNode }): JSX.Element {
  return (
    <Card className="py-10 text-center">
      <div className="text-lg font-semibold">{title}</div>
      {children ? <div className="mt-2 text-sm text-slate-400">{children}</div> : null}
    </Card>
  );
}
export function Topic({ name }: { name: string }): JSX.Element {
  return <span dir="ltr" className="inline-block">{name}</span>;
}
