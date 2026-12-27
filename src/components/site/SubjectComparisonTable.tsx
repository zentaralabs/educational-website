"use client";

import { useState } from "react";
import Link from "next/link";
import { formatCurrency, formatTuitionRange, tuitionFitsBudget } from "@/lib/format";
import { standaloneUnconfirmed, STANDALONE_UNCONFIRMED_LABEL } from "@/lib/course-registration";
import type { SubjectProgram } from "@/lib/queries/public-subjects";

const PAGE_SIZE = 12;

function formatDuration(years: number | null): string {
  if (years == null || years <= 0) return "—";
  // Whole or half years read naturally as years; the odd accelerated
  // lengths (Bond's 1.3-year master's, a 0.7-year honours year) read more
  // clearly as a month count.
  const isWholeOrHalf = Math.abs(years * 2 - Math.round(years * 2)) < 0.01;
  if (isWholeOrHalf && years >= 1) {
    const v = Math.round(years * 2) / 2;
    return `${v} year${v === 1 ? "" : "s"}`;
  }
  const months = Math.round(years * 12);
  return `${months} months`;
}

function shortCity(city: string): string {
  return city.split(/[,(]/)[0].trim();
}

/**
 * Cross-university comparison of every published program matched to a
 * subject — the one view a single university's own site can't give a
 * prospective student. Sorted by institution and program name because listed
 * fee periods and currencies may differ; client-side filters use the existing dataset.
 */
export function SubjectComparisonTable({
  subjectName,
  programs,
}: {
  subjectName: string;
  programs: SubjectProgram[];
}) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [maxListedFee, setMaxListedFee] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [view, setView] = useState<"cards" | "table">("cards");
  const [selected, setSelected] = useState<string[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const shortlisted = selected.flatMap((id) => {
    const program = programs.find((p) => p.id === id);
    return program ? [program] : [];
  });

  function toggleCourse(id: string) {
    setSelected((current) => current.includes(id)
      ? current.filter((value) => value !== id)
      : current.length < 4 ? [...current, id] : current);
  }

  function programHref(p: SubjectProgram) {
    return p.hasOwnPage
      ? `/universities/${p.universitySlug}/programs/${p.slug}`
      : `/universities/${p.universitySlug}#programs`;
  }

  function fee(p: SubjectProgram) {
    return p.tuition == null || !Number.isFinite(p.tuition) || p.tuition <= 0 ? "—" : formatTuitionRange(p.tuition, p.tuitionMax, p.currency);
  }

  function comparisonButton(p: SubjectProgram) {
    const checked = selected.includes(p.id);
    return <button type="button" aria-pressed={checked}
      aria-label={`${checked ? "Remove from comparison" : "Add to comparison"}: ${p.name}, ${p.universityName}`}
      disabled={!checked && selected.length >= 4}
      onClick={() => toggleCourse(p.id)}
      className="subject-js-only min-h-11 rounded-lg border border-line bg-paper px-3 py-2 text-sm font-semibold text-brand hover:bg-mist focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50">
      {checked ? "✓ Selected" : "+ Compare"}
    </button>;
  }
  const levels = [...new Set(programs.map((p) => p.degreeLevel).filter((v): v is string => Boolean(v)))].sort();
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = programs.filter((p) =>
    (!level || p.degreeLevel === level) &&
    (!maxListedFee || (p.currency === "AUD" && tuitionFitsBudget(p.tuition, p.tuitionMax, Number(maxListedFee)))) &&
    words.every((word) => `${p.name} ${p.universityName} ${p.universityCity ?? ""}`.toLowerCase().includes(word)),
  );
  if (programs.length === 0) return null;

  const sorted = [...filtered].sort((a, b) => {
    return (
      a.universityName.localeCompare(b.universityName) ||
      a.name.localeCompare(b.name)
    );
  });
  const rows = sorted.slice(0, limit);
  const capped = sorted.length > limit;

  return (
    <section id="compare-programs" className="mt-6 scroll-mt-6">
      <h2 className="mb-2 font-body text-xl font-semibold text-ink">Compare {subjectName} programs</h2>
      <p className="mb-4 text-sm text-slate">Explore catalogued courses across Australian institutions. <span className="subject-js-only">Select up to four to review listed course-level figures side by side.</span></p>
      <noscript><style>{".subject-nojs-directory{display:block!important}.subject-js-only{display:none!important}"}</style></noscript>
      <div className="subject-js-only grid gap-3 rounded-xl border border-line bg-mist/50 p-4 sm:grid-cols-3">
        <label className="grid gap-1 text-sm font-medium text-ink">Search courses
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE_SIZE); }} placeholder="Course, university or city" className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 text-sm" />
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">Degree level
          <select value={level} onChange={(e) => { setLevel(e.target.value); setLimit(PAGE_SIZE); }} className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 text-sm">
            <option value="">All levels</option>{levels.map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">Maximum listed fee (AUD)
          <select value={maxListedFee} onChange={(e) => { setMaxListedFee(e.target.value); setLimit(PAGE_SIZE); }} className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 text-sm">
            <option value="">Any listed fee</option>{[20000, 30000, 40000, 50000, 60000].map((v) => <option key={v} value={v}>{formatCurrency(v, "AUD")}</option>)}
          </select>
        </label>
      </div>
      <div className="subject-js-only my-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p aria-live="polite" className="text-slate">Showing {rows.length} of {filtered.length} matching programs ({programs.length} catalogued).</p>
        {(query || level || maxListedFee) && <button className="shrink-0 text-brand underline" onClick={() => { setQuery(""); setLevel(""); setMaxListedFee(""); setLimit(PAGE_SIZE); }}>Clear filters</button>}
      </div>
      <p className="mb-3 text-xs text-slate">Listed tuition may cover a year, study period or the whole course. Confirm the fee period with the provider; the figures are not directly comparable as annual costs. The maximum listed fee filter uses the upper end of a recorded AUD range, excluding unavailable or non-AUD amounts. It is not a budget estimate. IELTS means recorded course-specific overall scores only.</p>
      <div className="subject-js-only mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-line bg-mist p-1" role="group" aria-label="Results layout">
          {(["cards", "table"] as const).map((choice) => (
            <button type="button" key={choice} aria-pressed={view === choice} onClick={() => setView(choice)}
              className={`min-h-11 rounded-md px-4 text-sm font-semibold ${view === choice ? "bg-paper text-ink shadow-sm" : "text-slate"}`}>
              {choice === "cards" ? "Cards" : "Table"}
            </button>
          ))}
        </div>
        <p className="text-sm text-slate" aria-live="polite">{shortlisted.length} of 4 selected</p>
      </div>
      {shortlisted.length > 0 && (
        <div className="mb-4 rounded-xl border border-line bg-mist/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold text-ink">Your course shortlist</p>
            <button type="button" disabled={shortlisted.length < 2} aria-expanded={showComparison && shortlisted.length >= 2}
              onClick={() => setShowComparison(!showComparison)} className="min-h-11 rounded-lg bg-ink px-4 text-sm font-semibold text-white disabled:opacity-50">
              {showComparison && shortlisted.length >= 2 ? "Hide comparison" : "Compare selected"}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate">Select 2–4 courses. Your selection stays while filtering or changing layouts on this page. Confirm each fee period before making a cost comparison.</p>
          <ul className="mt-3 space-y-2">
            {shortlisted.map((p) => <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 break-words text-ink">{p.name} <span className="text-slate">· {p.universityName}</span></span>
              <button type="button" aria-label={`Remove ${p.name}, ${p.universityName}`} onClick={() => toggleCourse(p.id)} className="min-h-11 shrink-0 text-brand underline">Remove</button>
            </li>)}
          </ul>
          <button type="button" className="mt-2 min-h-11 text-sm text-brand underline" onClick={() => { setSelected([]); setShowComparison(false); }}>Clear shortlist</button>
          {showComparison && shortlisted.length >= 2 && (
            <div tabIndex={0} aria-label="Selected courses comparison" className="mt-3 overflow-x-auto rounded-lg border border-line bg-paper">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="sr-only">Selected courses compared side by side</caption>
                <thead><tr><th scope="col" className="p-3 text-slate">At a glance</th>{shortlisted.map((p) => <th key={p.id} scope="col" className="min-w-36 p-3 text-ink">{p.name}<span className="block font-normal text-slate">{p.universityName}</span>{standaloneUnconfirmed(p.id) && <span className="block text-xs font-normal text-slate">{STANDALONE_UNCONFIRMED_LABEL}</span>}</th>)}</tr></thead>
                <tbody>
                  {([["Listed tuition (fee period may vary)", fee], ["Degree level", (p: SubjectProgram) => p.degreeLevel ?? "—"], ["Duration", (p: SubjectProgram) => formatDuration(p.durationYears)], ["IELTS overall", (p: SubjectProgram) => p.ielts?.toFixed(1) ?? "—"], ["Location", (p: SubjectProgram) => p.universityCity ?? "—"]] as [string, (p: SubjectProgram) => string][]).map(([label, value]) => (
                    <tr key={label} className="border-t border-line"><th scope="row" className="p-3 font-medium text-slate">{label}</th>{shortlisted.map((p) => <td key={p.id} className="p-3 text-ink">{value(p)}</td>)}</tr>
                  ))}
                  <tr className="border-t border-line"><th scope="row" className="p-3 text-slate">Details</th>{shortlisted.map((p) => <td key={p.id} className="p-3"><Link prefetch={false} href={programHref(p)} className="font-semibold text-brand underline">{p.hasOwnPage ? "View course" : "University catalogue"}</Link></td>)}</tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {rows.length === 0 && <p className="mb-4 rounded-lg border border-dashed border-line p-4 text-sm text-slate">No matching programs. Try another listed-fee limit or degree level.</p>}

      {view === "cards" ? (
        <ul className="grid gap-3">
          {rows.map((p) => (
            <li key={p.id} className="rounded-2xl border border-line bg-paper p-4 sm:p-5">
              <div className="flex gap-3">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg bg-mist text-brand">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m3 9 9-5 9 5M4 10h16M6 10v7m6-7v7m6-7v7M4 18h16M3 21h18" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </span>
                <div className="min-w-0">
                  <Link prefetch={false} href={`/universities/${p.universitySlug}`} className="text-sm font-medium text-brand hover:underline">{p.universityName}</Link>
                  <p className="text-xs text-slate">{p.universityCity ?? "Location not listed"}</p>
                </div>
              </div>
              <h3 className="mt-3 font-body text-base font-semibold leading-snug text-ink">
                <Link prefetch={false} href={programHref(p)} className="hover:text-brand hover:underline">{p.name}</Link>
              </h3>
              {standaloneUnconfirmed(p.id) && <p className="mt-1 text-sm text-slate">{STANDALONE_UNCONFIRMED_LABEL}</p>}
              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-mist/50 p-3 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-slate">Listed tuition</dt><dd className="mt-1 font-semibold text-ink">{fee(p)}{fee(p) !== "—" && <span className="block text-xs font-normal text-slate">Fee period may vary</span>}</dd></div>
                <div><dt className="text-xs text-slate">Level</dt><dd className="mt-1 text-ink">{p.degreeLevel ?? "—"}</dd></div>
                <div><dt className="text-xs text-slate">Duration</dt><dd className="mt-1 text-ink">{formatDuration(p.durationYears)}</dd></div>
                <div><dt className="text-xs text-slate">IELTS overall</dt><dd className="mt-1 text-ink">{p.ielts?.toFixed(1) ?? "—"}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <Link prefetch={false} href={programHref(p)} aria-label={`${p.hasOwnPage ? "View course" : "University catalogue"}: ${p.name}`} className="inline-flex min-h-11 items-center rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-brand">{p.hasOwnPage ? "View course" : "University catalogue"} <span aria-hidden="true" className="ml-2">↗</span></Link>
                {comparisonButton(p)}
              </div>
            </li>
          ))}
        </ul>
      ) : rows.length > 0 && (
      <div className="overflow-x-auto rounded-xl border border-line" tabIndex={0} aria-label="Scrollable course comparison">
        <table className="w-full min-w-[40rem] border-collapse text-left">
          <caption className="sr-only">
            Catalogued {subjectName} programs at Australian institutions,
            with university, degree level, duration, listed tuition (fee period
            may vary), and recorded IELTS requirement, sorted by institution.
          </caption>
          <thead>
            <tr className="bg-mist font-body text-xs font-semibold text-slate">
              <th scope="col" className="px-3 py-2.5">University</th>
              <th scope="col" className="px-3 py-2.5">Program</th>
              <th scope="col" className="px-3 py-2.5">Level</th>
              <th scope="col" className="px-3 py-2.5 whitespace-nowrap">Duration</th>
              <th scope="col" className="px-3 py-2.5 whitespace-nowrap">Listed tuition</th>
              <th scope="col" className="px-3 py-2.5">IELTS</th><th scope="col" className="px-3 py-2.5">Compare</th>
            </tr>
          </thead>
          <tbody className="font-body text-sm">
            {rows.map((p, i) => (
              <tr
                key={p.id}
                className="align-top"
                style={{
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: "var(--color-line)",
                }}
              >
                <td className="px-3 py-3">
                  <Link
                    prefetch={false} href={`/universities/${p.universitySlug}`}
                    className="font-medium text-ink hover:text-status-open hover:underline"
                  >
                    {p.universityName}
                  </Link>
                  {p.universityCity && (
                    <span className="mt-0.5 block font-utility text-xs text-slate">
                      {shortCity(p.universityCity)}
                    </span>
                  )}
                </td>
                <td className="px-3 py-3">
                  {p.hasOwnPage ? (
                    <Link
                      prefetch={false} href={`/universities/${p.universitySlug}/programs/${p.slug}`}
                      className="text-ink hover:text-status-open hover:underline"
                    >
                      {p.name}
                    </Link>
                  ) : (
                    <Link prefetch={false} href={`/universities/${p.universitySlug}#programs`} className="text-ink hover:text-brand hover:underline">{p.name}<span className="block text-xs text-slate">University catalogue</span></Link>
                  )}
                  {standaloneUnconfirmed(p.id) && <span className="mt-1 block text-xs text-slate">{STANDALONE_UNCONFIRMED_LABEL}</span>}
                </td>
                <td className="px-3 py-3 text-slate">{p.degreeLevel ?? "—"}</td>
                <td className="px-3 py-3 whitespace-nowrap text-slate">
                  {formatDuration(p.durationYears)}
                </td>
                <td className="px-3 py-3 whitespace-nowrap font-utility font-medium text-status-open">
                  {fee(p)}
                  {fee(p) !== "—" && <span className="block text-xs font-normal text-slate">Fee period may vary</span>}
                </td>
                <td className="px-3 py-3 font-utility text-slate">
                  {p.ielts != null ? p.ielts.toFixed(1) : "—"}
                </td>
                <td className="px-3 py-3">{comparisonButton(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {capped && <button type="button" onClick={() => setLimit((n) => n + PAGE_SIZE)} className="subject-js-only mt-3 w-full rounded-lg border border-line bg-paper px-4 py-3 text-sm font-semibold text-brand">Show {Math.min(PAGE_SIZE, sorted.length - rows.length)} more programs ({sorted.length - rows.length} remaining)</button>}
      {/* A useful, compact no-JS continuation keeps every course discoverable
          in the HTML without rendering hundreds of full comparison cards.
          No-JS visitors can open course details but cannot use client filters. */}
      {capped && (
        <section className="subject-nojs-directory hidden mt-4" aria-label="Remaining course links">
          <h3 className="font-body text-base font-semibold text-ink">More courses</h3>
          <p className="mt-1 text-sm text-slate">Browse the remaining {sorted.length - rows.length} catalogued programs. Open a course or its university catalogue for details.</p>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {sorted.slice(limit).map((p) => (
              <li key={p.id} className="py-2.5 font-body text-sm">
                <Link prefetch={false} href={programHref(p)} className="font-semibold text-brand underline underline-offset-2 break-words">{p.name}</Link>
                <span className="block text-xs text-slate"><Link prefetch={false} href={`/universities/${p.universitySlug}`} className="underline underline-offset-2">{p.universityName}</Link>{!p.hasOwnPage && " · University catalogue"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-2 font-body text-xs text-slate">
        Figures are drawn from this site&rsquo;s catalogue and may change. A dash
        means the information is unavailable or unconfirmed. Confirm current
        international availability, exact tuition and its fee period with the provider.
      </p>
    </section>
  );
}
