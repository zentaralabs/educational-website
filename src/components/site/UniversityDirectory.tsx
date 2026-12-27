"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/format";
import { AU_STATES } from "@/lib/australia";
import { ArrowUpRightIcon } from "@/components/site/icons";

export type DirectoryUniversity = {
  slug: string;
  name: string;
  city: string | null;
  states: string[];
  type: string | null;
  isGo8: boolean;
  isRegional: boolean;
  minTuition: number | null;
  ielts: number | null;
  hasJulyIntake: boolean;
  intakeCount: number;
};

type TuitionBand = "any" | "lt30" | "30to45" | "gte45";
type SortKey = "name" | "tuition" | "ielts";
const INITIAL_LIMIT = 12;

const TUITION_BANDS: { key: TuitionBand; label: string; test: (n: number) => boolean }[] = [
  { key: "lt30", label: "Under A$30k", test: (n) => n < 30_000 },
  { key: "30to45", label: "A$30k to 45k", test: (n) => n >= 30_000 && n < 45_000 },
  { key: "gte45", label: "A$45k and up", test: (n) => n >= 45_000 },
];

const chip =
  "rounded-full border px-3 py-1.5 font-body text-sm transition-colors duration-150";
const chipOn = "border-status-open/50 bg-status-open/10 text-status-open";
const chipOff = "border-line bg-paper text-ink hover:border-status-open/40";

export function UniversityDirectory({
  universities,
}: {
  universities: DirectoryUniversity[];
}) {
  const [q, setQ] = useState("");
  const [moreFilters, setMoreFilters] = useState(false);
  const [state, setState] = useState("");
  const [type, setType] = useState<"" | "public" | "private">("");
  const [go8, setGo8] = useState(false);
  const [regional, setRegional] = useState(false);
  const [july, setJuly] = useState(false);
  const [ielts60, setIelts60] = useState(false);
  const [band, setBand] = useState<TuitionBand>("any");
  const [sort, setSort] = useState<SortKey>("name");
  const [limit, setLimit] = useState(INITIAL_LIMIT);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const bandDef = TUITION_BANDS.find((b) => b.key === band);

    const rows = universities.filter((u) => {
      if (needle && !u.name.toLowerCase().includes(needle)) return false;
      if (state && !u.states.includes(state)) return false;
      if (type && u.type !== type) return false;
      if (go8 && !u.isGo8) return false;
      if (regional && !u.isRegional) return false;
      if (july && !u.hasJulyIntake) return false;
      if (ielts60 && !(u.ielts != null && u.ielts <= 6.0)) return false;
      if (bandDef) {
        if (u.minTuition == null || !bandDef.test(u.minTuition)) return false;
      }
      return true;
    });

    rows.sort((a, b) => {
      if (sort === "tuition") {
        const av = a.minTuition ?? Number.POSITIVE_INFINITY;
        const bv = b.minTuition ?? Number.POSITIVE_INFINITY;
        if (av !== bv) return av - bv;
      }
      if (sort === "ielts") {
        const av = a.ielts ?? Number.POSITIVE_INFINITY;
        const bv = b.ielts ?? Number.POSITIVE_INFINITY;
        if (av !== bv) return av - bv;
      }
      return a.name.localeCompare(b.name);
    });

    return rows;
  }, [universities, q, state, type, go8, regional, july, ielts60, band, sort]);

  const anyFilter =
    q || state || type || go8 || regional || july || ielts60 || band !== "any" || sort !== "name";

  const advancedCount = [Boolean(type), go8, regional, july, ielts60].filter(Boolean).length;

  function reset() {
    setQ("");
    setState("");
    setType("");
    setGo8(false);
    setRegional(false);
    setJuly(false);
    setIelts60(false);
    setBand("any");
    setSort("name");
    setLimit(INITIAL_LIMIT);
  }

  return (
    <div className="mt-4">
      <noscript>
        <style>{".university-over-limit{display:list-item!important}.university-js-only{display:none!important}"}</style>
        <p className="mb-3 font-body text-sm text-slate">Browse all universities and colleges below. Search, filters and sorting require JavaScript.</p>
      </noscript>
      <div className="university-js-only flex flex-col gap-3 rounded-xl border border-line bg-paper p-3 sm:p-4">
        <div className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1.5fr_1fr_1fr]">
          <input
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setLimit(INITIAL_LIMIT); }}
            aria-label="Search universities by name"
            placeholder="Search by name"
            className="col-span-2 min-w-0 rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand sm:col-span-1"
          />
          <select
            aria-label="Filter by state"
            value={state}
            onChange={(e) => { setState(e.target.value); setLimit(INITIAL_LIMIT); }}
            className="min-w-0 max-w-full rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <option value="">All states</option>
            {AU_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
          <select aria-label="Filter by annual tuition" value={band} onChange={(e) => { setBand(e.target.value as TuitionBand); setLimit(INITIAL_LIMIT); }} className="w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink">
            <option value="any">Any tuition</option>
            {TUITION_BANDS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <select
            aria-label="Sort universities"
            value={sort}
            onChange={(e) => { setSort(e.target.value as SortKey); setLimit(INITIAL_LIMIT); }}
            className="min-w-0 max-w-full rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <option value="name">Sort: name</option>
            <option value="tuition">Sort: tuition (low to high)</option>
            <option value="ielts">Sort: IELTS (low to high)</option>
          </select>
          <button
          type="button"
          aria-expanded={moreFilters}
          aria-controls="university-extra-filters"
          onClick={() => setMoreFilters((value) => !value)}
          className="rounded-lg border border-line bg-mist px-3 py-2 text-sm font-semibold text-ink"
        >
          {moreFilters ? "Fewer filters −" : "More filters +"}{advancedCount > 0 && ` (${advancedCount} active)`}
        </button>
        </div>
        <div id="university-extra-filters" className={`${moreFilters ? "flex" : "hidden"} flex-wrap items-center gap-2 rounded-lg border-t border-line bg-mist/40 p-3`}>
          <select
            aria-label="Filter by institution type"
            value={type}
            onChange={(e) => { setType(e.target.value as "" | "public" | "private"); setLimit(INITIAL_LIMIT); }}
            className="min-w-0 max-w-full rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <option value="">Public &amp; private</option>
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
          <button
            type="button"
            aria-pressed={go8}
            onClick={() => { setGo8((v) => !v); setLimit(INITIAL_LIMIT); }}
            className={`${chip} ${go8 ? chipOn : chipOff}`}
          >
            Group of Eight
          </button>
          <button
            type="button"
            aria-pressed={regional}
            onClick={() => { setRegional((v) => !v); setLimit(INITIAL_LIMIT); }}
            className={`${chip} ${regional ? chipOn : chipOff}`}
          >
            Regional location
          </button>
          <button
            type="button"
            aria-pressed={july}
            onClick={() => { setJuly((v) => !v); setLimit(INITIAL_LIMIT); }}
            className={`${chip} ${july ? chipOn : chipOff}`}
          >
            Mid-year (July) intake
          </button>
          <button
            type="button"
            aria-pressed={ielts60}
            onClick={() => { setIelts60((v) => !v); setLimit(INITIAL_LIMIT); }}
            className={`${chip} ${ielts60 ? chipOn : chipOff}`}
          >
            Institutional IELTS ≤ 6.0
          </button>
          <p className="w-full text-xs text-slate">These are institution-level indicators; exact campus, English and intake rules depend on the course.</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span aria-live="polite" aria-atomic="true" className="university-js-only font-body text-sm font-semibold text-ink">
          {filtered.length} of {universities.length} universities{filtered.length > limit ? ` · showing ${limit}` : ""}
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {anyFilter && (
            <button type="button" onClick={reset} className="university-js-only min-h-10 font-body text-sm font-semibold text-brand underline underline-offset-2">
              Clear filters
            </button>
          )}
          <Link href="/compare/universities" prefetch={false} className="inline-flex min-h-10 items-center font-body text-sm font-semibold text-brand underline underline-offset-2">
            Compare universities →
          </Link>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 rounded-xl border border-line bg-mist/45 p-5 text-center font-body text-sm text-slate">
          No universities match those filters. <button type="button" onClick={reset} className="university-js-only font-semibold text-brand underline">Clear filters</button>
        </div>
      ) : (
        <ul id="university-directory-results" className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((u, index) => (
            <li key={u.slug} className={index >= limit ? "hidden university-over-limit" : ""}>
              <Link prefetch={false} href={`/universities/${u.slug}`} className="group flex h-full min-w-0 flex-col gap-2 rounded-xl border border-line bg-paper p-4 transition-colors hover:border-brand/50 hover:bg-mist/45 focus-visible:outline-2 focus-visible:outline-brand">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 break-words font-body text-base leading-snug font-semibold text-ink group-hover:underline">
                    {u.name}
                  </h2>
                  <ArrowUpRightIcon className="mt-1 h-4 w-4 shrink-0 text-slate" />
                </div>
                <span className="font-body text-sm leading-snug text-slate">
                  {u.city || "Location not listed"}{u.type && <> · <span className="capitalize">{u.type}</span></>}
                </span>
                <span className="rounded-md bg-mist/65 px-2.5 py-2 font-body text-xs text-slate">
                  Lowest listed course fee
                  <span className="mt-0.5 block font-body text-base font-semibold leading-snug text-status-open">
                    {u.minTuition != null ? `From ${formatCurrency(u.minTuition, "AUD")}/yr` : "Not listed"}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-xs text-slate">
                  {u.ielts != null ? <span>Institutional IELTS {u.ielts.toFixed(1)}</span> : <span>IELTS not listed</span>}
                  {u.hasJulyIntake && <span>July intake listed</span>}
                  {u.isGo8 && <span className="rounded-md border border-line px-2 py-1">Group of Eight</span>}
                  {u.isRegional && <span className="rounded-md border border-line px-2 py-1">Regional location</span>}
                </span>
                <span className="font-body text-xs font-semibold text-brand">View university →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {filtered.length > limit && (
        <div className="university-js-only mt-6 flex justify-center">
          <button type="button" onClick={() => setLimit((n) => n + INITIAL_LIMIT)} className="min-h-11 rounded-lg border border-brand/50 bg-paper px-5 py-2 font-body text-sm font-semibold text-brand hover:bg-mist focus-visible:outline-2 focus-visible:outline-brand">
            Show {Math.min(INITIAL_LIMIT, filtered.length - limit)} more universities
          </button>
        </div>
      )}
    </div>
  );
}
