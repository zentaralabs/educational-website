"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/site/icons";

export type BrowserVisa = {
  slug: string;
  code: string;
  name: string;
  category: string;
  stream: string | null;
  short_description: string | null;
  is_points_tested: boolean;
  min_points: number | null;
  stay_period: string | null;
  leads_to_pr: boolean;
};

type Group = { key: string; label: string };

function VisaCard({ v }: { v: BrowserVisa }) {
  return (
    <Link
      href={`/visas/${v.slug}`}
      className="group flex h-full flex-col gap-1.5 rounded-xl border border-line bg-paper p-4 hover:border-status-open" prefetch={false}
    >
      <span className="font-body text-xs font-semibold text-status-open break-words">
        Subclass {v.code}
        {v.stream && ` · ${v.stream}`}
      </span>
      <div className="flex items-start justify-between gap-3">
        <h4 className="min-w-0 font-body text-base leading-snug font-semibold text-ink group-hover:underline">
          {v.name}
        </h4>
        <ArrowUpRightIcon className="mt-1 h-4 w-4 flex-shrink-0 text-slate transition-colors duration-150 group-hover:text-status-open" />
      </div>
      {v.short_description && (
        <p className="font-body text-sm leading-relaxed text-slate">{v.short_description}</p>
      )}
      <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-body text-xs text-slate">
        {v.stay_period && <span>Stay: {v.stay_period}</span>}
        {v.is_points_tested && v.min_points != null && <span>Points floor: {v.min_points}</span>}
        {v.leads_to_pr && <span>PR or potential pathway</span>}
      </span>
    </Link>
  );
}

/**
 * Category browser for the /visas index.
 * All visas render up front (crawlable, works without JS); the category buttons
 * filter what's visible. "All" keeps the grouped view.
 */
export function VisasBrowser({
  visas,
  groups,
}: {
  visas: BrowserVisa[];
  groups: Group[];
}) {
  const [active, setActive] = useState<string>("all");

  const countFor = (key: string) =>
    key === "all" ? visas.length : visas.filter((v) => v.category === key).length;

  const filters = [{ key: "all", label: "All" }, ...groups.filter((g) => countFor(g.key) > 0)];

  return (
    <section id="visa-directory" aria-labelledby="visa-directory-title" className="mt-6 scroll-mt-6">
      <h2 id="visa-directory-title" className="font-body text-[1.35rem] leading-snug font-semibold text-ink">Find visas by purpose</h2>
      <p className="mt-1 font-body text-sm text-slate">Choose a category to narrow the published visa directory.</p>
      <div role="group" aria-label="Filter visa categories" className="mt-3 flex flex-wrap gap-2">
        {filters.map((tab) => {
          const selected = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={selected}
              onClick={() => setActive(tab.key)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-2 text-left font-body text-sm font-medium transition-colors ${selected
                ? "border-status-open bg-status-open text-white"
                : "border-line bg-paper text-ink hover:border-status-open"
              }`}
            >
              {tab.label}
              <span className={selected ? "text-white" : "text-slate"}>{countFor(tab.key)}</span>
            </button>
          );
        })}
      </div>

      <p role="status" className="mt-3 font-body text-xs text-slate">Showing {countFor(active)} of {visas.length} published visas</p>
      <div className="mt-4 flex flex-col gap-7">
        {groups
          .filter((group) => active === "all" || active === group.key)
          .map((group) => {
            const items = visas.filter((v) => v.category === group.key);
            if (items.length === 0) return null;
            return (
              <section key={group.key}>
                <div className="mb-4 flex items-baseline gap-3 border-b border-line pb-2">
                  <h3 className="font-body text-lg font-semibold text-ink">{group.label}</h3>
                  <span className="font-body text-xs text-slate">
                    {items.length} {items.length === 1 ? "visa" : "visas"}
                  </span>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {items.map((v) => (
                    <li key={v.slug}>
                      <VisaCard v={v} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
      </div>
    </section>
  );
}
