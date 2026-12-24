import type { ReactNode } from "react";

export function ScorePanel({
  title, total, answered, count, note, children, testId,
}: {
  title: string;
  total: number | null;
  answered: number;
  count: number;
  note: string;
  children?: ReactNode;
  testId?: string;
}) {
  return (
    <aside id="calculator-score" className="min-w-0 self-start scroll-mt-28 rounded-lg border border-line bg-mist/70 p-4 sm:p-5 lg:sticky lg:top-24">
      <div aria-live="polite" aria-atomic="true">
        <h3 className="font-body text-sm font-semibold text-ink">{title}</h3>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-4xl font-semibold leading-none tabular-nums text-ink sm:text-5xl" data-testid={testId}>
            {total === null ? "—" : total.toLocaleString("en-AU")}
          </span>
          <span className="text-sm text-slate">points</span>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2 text-xs font-medium text-slate">
          <span>{answered} of {count} answered</span>
          <span>{Math.round(answered / count * 100)}%</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div className="h-full rounded-full bg-status-open transition-[width]" style={{ width: `${answered / count * 100}%` }} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink">{note}</p>
      </div>
      {children}
    </aside>
  );
}

export const workspaceClass = "mt-5 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] lg:items-start";
export const fieldClass = "min-h-11 w-full min-w-0 rounded-md border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-status-open";
