"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/site/icons";

type ListKey = "mltssl" | "stsol" | "rol" | "csol";
export type OccupationFinderRow = {
  slug: string;
  name: string;
  anzscoCode: string;
  summary: string | null;
} & Record<ListKey, boolean | null>;

const LISTS: { key: ListKey; label: string }[] = [
  { key: "mltssl", label: "MLTSSL" },
  { key: "stsol", label: "STSOL" },
  { key: "rol", label: "ROL" },
  { key: "csol", label: "CSOL" },
];
const INITIAL_LIMIT = 12;
const controlClass = "mt-1.5 min-h-11 w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export function occupationMatches(row: OccupationFinderRow, query: string, list: string) {
  if (list && !LISTS.some((l) => l.key === list && row[l.key] === true)) return false;
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  // A partial number supports typing ahead; a complete six-digit code
  // matches exactly. Tolerate ANZSCO prefix and formatting spaces/hyphens.
  const codeQuery = needle.match(/^(?:anzsco\s*)?(\d[\d\s-]*)$/);
  if (codeQuery) {
    const code = codeQuery[1].replace(/\D/g, "");
    return code.length >= 6 ? row.anzscoCode === code : row.anzscoCode.startsWith(code);
  }
  const normalizedName = row.name.toLowerCase();
  return needle.split(/\s+/).every((term) => normalizedName.includes(term));
}

export function OccupationFinder({ rows }: { rows: OccupationFinderRow[] }) {
  const [query, setQuery] = useState("");
  const [list, setList] = useState("");
  const [limit, setLimit] = useState(INITIAL_LIMIT);
  const matches = useMemo(() => rows.filter((row) => occupationMatches(row, query, list)), [rows, query, list]);
  const matched = new Set(matches.map((row) => row.slug));
  const shown = new Set(matches.slice(0, limit).map((row) => row.slug));
  function reset() { setQuery(""); setList(""); setLimit(INITIAL_LIMIT); }

  if (!rows.length) return <p className="mt-8 font-body text-base text-slate">No occupations published yet.</p>;

  return (
    <div className="mt-5">
      <noscript>
        <style>{".occupation-over-limit{display:list-item!important}.occupation-js-only{display:none!important}"}</style>
        <p className="mb-4 font-body text-sm text-slate">Browse all occupations below. Search and list filters require JavaScript.</p>
      </noscript>
      <section aria-label="Find an occupation" className="occupation-js-only rounded-xl border border-line bg-paper p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <label className="min-w-0 font-body text-sm font-semibold text-ink">
            Search occupations
            <input type="search" value={query} placeholder="e.g. Accountant or 221111" className={controlClass} onChange={(e) => { setQuery(e.target.value); setLimit(INITIAL_LIMIT); }} />
          </label>
          <label className="min-w-0 font-body text-sm font-semibold text-ink">
            Recorded list membership
            <select value={list} className={controlClass} onChange={(e) => { setList(e.target.value); setLimit(INITIAL_LIMIT); }}>
              <option value="">All occupations</option>
              {LISTS.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
            </select>
          </label>
        </div>
      </section>

      <div className="occupation-js-only mt-3 flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" aria-atomic="true" className="font-body text-sm font-semibold text-ink">
          {matches.length} of {rows.length} occupations{matches.length > limit ? ` · showing ${limit}` : ""}
        </p>
        <button type="button" onClick={reset} className="min-h-10 font-body text-sm font-semibold text-brand underline underline-offset-2">Clear filters</button>
      </div>
      {matches.length === 0 && (
        <div className="mt-4 rounded-xl border border-line bg-mist/45 p-5 text-center font-body text-sm text-slate">
          No occupations match these filters. <button type="button" onClick={reset} className="font-semibold text-brand underline">Clear filters</button>
        </div>
      )}
      <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => {
          const memberships = LISTS.filter((l) => row[l.key] === true);
          return (
            <li key={row.slug} className={!matched.has(row.slug) ? "hidden" : !shown.has(row.slug) ? "hidden occupation-over-limit" : ""}>
              <Link prefetch={false} href={`/occupations/${row.slug}`} className="group flex h-full min-w-0 flex-col gap-2 rounded-xl border border-line bg-paper p-4 transition-colors hover:border-brand/50 hover:bg-mist/45 focus-visible:outline-2 focus-visible:outline-brand">
                <p className="font-utility text-xs text-slate">ANZSCO {row.anzscoCode || "Not recorded"}</p>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 break-words font-display text-lg font-semibold leading-snug text-ink group-hover:underline">{row.name}</h2>
                  <ArrowUpRightIcon className="mt-1 h-4 w-4 shrink-0 text-slate" />
                </div>
                {row.summary && <p className="line-clamp-2 font-body text-sm leading-snug text-slate">{row.summary}</p>}
                <div className="mt-auto flex flex-wrap gap-1.5 pt-1 font-utility text-xs">
                  {memberships.length ? memberships.map((l) => <span key={l.key} className="rounded-md border border-brand/25 bg-brand/10 px-2 py-1 text-brand">{l.label}</span>) : <span className="rounded-md border border-line px-2 py-1 text-slate">No list membership recorded</span>}
                </div>
                <span className="font-body text-xs font-semibold text-brand">View occupation →</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {matches.length > limit && (
        <div className="occupation-js-only mt-6 flex justify-center">
          <button type="button" onClick={() => setLimit((n) => n + INITIAL_LIMIT)} className="min-h-11 rounded-lg border border-brand/50 bg-paper px-5 py-2 font-body text-sm font-semibold text-brand hover:bg-mist focus-visible:outline-2 focus-visible:outline-brand">
            Show {Math.min(INITIAL_LIMIT, matches.length - limit)} more occupations
          </button>
        </div>
      )}
    </div>
  );
}
