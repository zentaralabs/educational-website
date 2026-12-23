import type { ReactNode } from "react";

/**
 * The "at a glance" fact cards shared by the visa and scholarship pages
 * (and anywhere else a short label/value reference grid fits). Null values
 * drop out, so callers can list every possible fact unconditionally.
 */
export function Fact({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  if (!value) return null;
  return (
    <div className={`min-w-0 border-b border-line py-3 ${value.length > 140 ? "sm:col-span-2 lg:col-span-3" : ""}`}>
      <dt className="font-utility text-xs font-semibold tracking-wide text-slate uppercase">
        {label}
      </dt>
      <dd className="mt-1 font-body text-[0.95rem] font-medium leading-relaxed text-ink [overflow-wrap:anywhere]">
        {value}
      </dd>
    </div>
  );
}

export function FactGrid({ children }: { children: ReactNode }) {
  return (
    <dl className="mt-3 grid gap-x-6 border-t border-line sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
  );
}
