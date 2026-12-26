"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SCHOLARSHIP_SCOPE_LABELS, SCHOLARSHIP_SCOPE_ORDER } from "@/lib/scholarship-scopes";
import { ArrowUpRightIcon } from "@/components/site/icons";

export type ScholarshipFinderRow = {
  slug: string;
  name: string;
  scope: string;
  amount: string | null;
  studyLevel: string | null;
  separateApplication: boolean | null;
  universities: string[];
  deadline: { label: string; passed: boolean } | null;
};

const INITIAL_LIMIT = 12;
const scopeLabel = (scope: string) => SCHOLARSHIP_SCOPE_LABELS[scope] ?? scope;
const levelLabel = (level: string) => level === "Any" ? "Any (as listed)" : level;
const applicationLabel = (value: boolean | null) =>
  value === true ? "Separate application" : value === false ? "Automatic on admission" : "Application not specified";

export function scholarshipMatches(row: ScholarshipFinderRow, filters: {
  query: string;
  level: string;
  scope: string;
  application: string;
}) {
  const terms = filters.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const fields = [row.name, ...row.universities].map((field) => field.toLowerCase());
  return (!terms.length || fields.some((field) => terms.every((term) => field.includes(term)))) &&
    (!filters.level || row.studyLevel === filters.level) &&
    (!filters.scope || row.scope === filters.scope) &&
    (!filters.application ||
      (filters.application === "separate" && row.separateApplication === true) ||
      (filters.application === "automatic" && row.separateApplication === false) ||
      (filters.application === "unspecified" && row.separateApplication === null));
}

const controlClass = "mt-1.5 min-h-11 w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-status-open";

export function ScholarshipFinder({ rows, initialLevel }: {
  rows: ScholarshipFinderRow[];
  initialLevel: string;
}) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState(initialLevel);
  const [scope, setScope] = useState("");
  const [application, setApplication] = useState("");
  const [limit, setLimit] = useState(INITIAL_LIMIT);
  const [showFilters, setShowFilters] = useState(false);
  const levels = useMemo(() => [...new Set(rows.map((r) => r.studyLevel).filter((x): x is string => Boolean(x)))].sort(), [rows]);
  const scopes = useMemo(() => [
    ...SCHOLARSHIP_SCOPE_ORDER.filter((s) => rows.some((r) => r.scope === s)),
    ...new Set(rows.map((r) => r.scope).filter((s) => !SCHOLARSHIP_SCOPE_ORDER.includes(s))),
  ], [rows]);
  const ordered = useMemo(() => scopes.flatMap((s) => rows.filter((r) => r.scope === s)), [rows, scopes]);
  const matches = useMemo(() => ordered.filter((r) => scholarshipMatches(r, { query, level, scope, application })), [ordered, query, level, scope, application]);
  const matchSlugs = new Set(matches.map((r) => r.slug));
  const visibleSlugs = new Set(matches.slice(0, limit).map((r) => r.slug));
  const reset = () => {
    setQuery(""); setLevel(""); setScope(""); setApplication(""); setLimit(INITIAL_LIMIT);
  };

  return (
    <div className="mt-6">
      {/* Every matching award remains reachable without JavaScript. Only the
          progressive reveal is reversed by this no-script stylesheet; filter
          exclusions on a legacy level URL stay excluded. */}
      <noscript>
        <style>{".scholarship-over-limit{display:list-item!important}.scholarship-group-over-limit{display:block!important}.scholarship-js-only{display:none!important}"}</style>
        <p className="mb-3 font-body text-sm text-slate">Browse all awards or choose a recorded study level.</p>
        <nav aria-label="Study level" className="mb-4 flex flex-wrap gap-3 font-body text-sm">
          <Link prefetch={false} href="/scholarships" className="underline">All levels</Link>
          {levels.map((l) => <Link key={l} prefetch={false} href={`/scholarships?level=${encodeURIComponent(l)}`} className="underline">{levelLabel(l)}</Link>)}
        </nav>
      </noscript>
      <section aria-label="Find scholarships" className="scholarship-js-only rounded-xl border border-line bg-paper p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <label className="min-w-0 font-body text-sm font-semibold text-ink">
            Search awards
            <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(INITIAL_LIMIT); }} placeholder="Scholarship or university name" className={controlClass} />
          </label>
          <button type="button" aria-expanded={showFilters} aria-controls="scholarship-facets" onClick={() => setShowFilters((open) => !open)} className="min-h-11 rounded-lg border border-line bg-paper px-3 py-2 text-left font-body text-sm font-semibold text-ink sm:hidden">
            {showFilters ? "Hide filters" : "More filters"}{[level, scope, application].filter(Boolean).length > 0 ? ` (${[level, scope, application].filter(Boolean).length} active)` : ""}
          </button>
          <div id="scholarship-facets" className={`${showFilters ? "grid" : "hidden"} gap-3 sm:contents`}>
          <label className="min-w-0 font-body text-sm font-semibold text-ink">
            Study level
            <select value={level} onChange={(e) => { setLevel(e.target.value); setLimit(INITIAL_LIMIT); }} className={controlClass}>
              <option value="">All listed levels</option>
              {level && !levels.includes(level) && <option value={level}>{level}</option>}
              {levels.map((l) => <option key={l} value={l}>{levelLabel(l)}</option>)}
            </select>
          </label>
          <label className="min-w-0 font-body text-sm font-semibold text-ink">
            Funding provider
            <select value={scope} onChange={(e) => { setScope(e.target.value); setLimit(INITIAL_LIMIT); }} className={controlClass}>
              <option value="">All providers</option>
              {scopes.map((s) => <option key={s} value={s}>{scopeLabel(s)}</option>)}
            </select>
          </label>
          <label className="min-w-0 font-body text-sm font-semibold text-ink">
            Application
            <select value={application} onChange={(e) => { setApplication(e.target.value); setLimit(INITIAL_LIMIT); }} className={controlClass}>
              <option value="">All application types</option>
              <option value="automatic">Automatic on admission</option>
              <option value="separate">Separate application</option>
              <option value="unspecified">Not specified</option>
            </select>
          </label>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-body text-xs text-slate">Filters use recorded award fields. A match does not establish eligibility; check each award’s conditions.</p>
          <button type="button" onClick={reset} className="min-h-10 font-body text-sm font-semibold text-status-open underline underline-offset-2">Clear filters</button>
        </div>
      </section>

      <div className="scholarship-js-only mt-5 flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" aria-atomic="true" className="font-body text-sm font-semibold text-ink">{matches.length} of {rows.length} scholarships{matches.length > limit ? ` · showing ${limit}` : ""}</p>
      </div>

      {matches.length === 0 && (
        <div className="mt-4 rounded-xl border border-line bg-mist/45 p-5 text-center font-body text-sm text-slate">
          No scholarships match these filters. <button type="button" onClick={reset} className="scholarship-js-only font-semibold text-status-open underline">Clear filters</button>
        </div>
      )}

      <div className="mt-4 space-y-6">
        {scopes.map((s) => {
          const group = ordered.filter((r) => r.scope === s);
          const groupMatches = group.filter((r) => matchSlugs.has(r.slug));
          const groupVisible = group.some((r) => visibleSlugs.has(r.slug));
          return (
            <section key={s} className={!groupMatches.length ? "hidden" : !groupVisible ? "hidden scholarship-group-over-limit" : ""}>
              <h2 className="mb-3 flex flex-wrap items-baseline gap-x-2 font-display text-xl font-semibold text-ink">
                {scopeLabel(s)}
                <span className="font-body text-xs font-normal text-slate">({groupMatches.length})</span>
              </h2>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {group.map((r) => (
                  <li key={r.slug} className={!matchSlugs.has(r.slug) ? "hidden" : !visibleSlugs.has(r.slug) ? "hidden scholarship-over-limit" : ""}>
                    <Link prefetch={false} href={`/scholarships/${r.slug}`} className="group flex h-full min-w-0 flex-col gap-2 rounded-xl border border-line bg-paper p-4 transition-colors hover:border-status-open/50 hover:bg-mist/40 focus-visible:outline-2 focus-visible:outline-status-open">
                      {r.universities.length > 0 && <p className="font-body text-xs leading-snug text-slate">{r.universities[0]}{r.universities.length > 1 && ` · +${r.universities.length - 1} more`}</p>}
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="min-w-0 break-words font-display text-lg font-semibold leading-snug text-ink group-hover:underline">{r.name}</h3>
                        <ArrowUpRightIcon className="mt-1 h-4 w-4 shrink-0 text-slate" />
                      </div>
                      {r.amount && <p className="rounded-md bg-status-open/8 px-2.5 py-2 font-body text-sm font-semibold leading-snug text-status-open">{r.amount}</p>}
                      <div className="mt-auto flex flex-wrap gap-x-2 gap-y-1 pt-1 font-body text-xs text-slate">
                        <span className="rounded-md border border-line px-2 py-1">{r.studyLevel ? levelLabel(r.studyLevel) : "Level not specified"}</span>
                        <span className="rounded-md border border-line px-2 py-1">{applicationLabel(r.separateApplication)}</span>
                      </div>
                      <p className="font-body text-xs leading-relaxed text-slate">
                        {r.deadline ? (r.deadline.passed ? `Last round closed ${r.deadline.label}; check for the next` : `Listed deadline: ${r.deadline.label}`) : "Deadline not listed"}
                      </p>
                      <span className="mt-1 font-body text-xs font-semibold text-status-open">View scholarship →</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {matches.length > limit && (
        <div className="scholarship-js-only mt-6 flex justify-center">
          <button type="button" onClick={() => setLimit((n) => n + INITIAL_LIMIT)} className="min-h-11 rounded-lg border border-status-open/50 bg-paper px-5 py-2 font-body text-sm font-semibold text-status-open hover:bg-mist focus-visible:outline-2 focus-visible:outline-status-open">
            Show {Math.min(INITIAL_LIMIT, matches.length - limit)} more scholarships
          </button>
        </div>
      )}
    </div>
  );
}
