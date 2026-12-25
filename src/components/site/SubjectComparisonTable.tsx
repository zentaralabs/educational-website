"use client";

import { useState } from "react";
import Link from "next/link";
import { formatCurrency, formatTuitionRange, tuitionFitsBudget } from "@/lib/format";
import { standaloneUnconfirmed, STANDALONE_UNCONFIRMED_LABEL } from "@/lib/course-registration";
import type { SubjectProgram } from "@/lib/queries/public-subjects";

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
 * prospective student. Sorted cheapest-first (unpriced rows last), then by
 * university, with client-side filters over the existing dataset.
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
  const [budget, setBudget] = useState("");
  const [limit, setLimit] = useState(60);
  const levels = [...new Set(programs.map((p) => p.degreeLevel).filter((v): v is string => Boolean(v)))].sort();
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = programs.filter((p) =>
    (!level || p.degreeLevel === level) &&
    (!budget || (p.currency === "AUD" && tuitionFitsBudget(p.tuition, p.tuitionMax, Number(budget)))) &&
    words.every((word) => `${p.name} ${p.universityName} ${p.universityCity ?? ""}`.toLowerCase().includes(word)),
  );
  if (programs.length === 0) return null;

  const sorted = [...filtered].sort((a, b) => {
    if (a.tuition == null && b.tuition != null) return 1;
    if (b.tuition == null && a.tuition != null) return -1;
    if (a.tuition != null && b.tuition != null && a.tuition !== b.tuition)
      return a.tuition - b.tuition;
    return (
      a.universityName.localeCompare(b.universityName) ||
      a.name.localeCompare(b.name)
    );
  });
  const rows = sorted.slice(0, limit);
  const capped = sorted.length > limit;

  return (
    <section id="compare-programs" className="mt-6 scroll-mt-6">
      <h2 className="mb-2 font-display text-xl font-semibold text-ink">Compare {subjectName} programs</h2>
      <p className="mb-4 text-sm text-slate">Indicative annual international tuition, lowest listed amount first. Budget filters use the upper end of published ranges. IELTS shows course-specific overall scores only. Confirm the exact course requirements before applying.</p>
      <div className="grid gap-2 rounded-xl border border-line bg-mist/50 p-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm font-medium text-ink">Course, university or city
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(60); }} placeholder="Search programs" className="w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 text-sm" />
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">Degree level
          <select value={level} onChange={(e) => { setLevel(e.target.value); setLimit(60); }} className="w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 text-sm">
            <option value="">All levels</option>{levels.map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium text-ink">Maximum annual tuition (AUD)
          <select value={budget} onChange={(e) => { setBudget(e.target.value); setLimit(60); }} className="w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 text-sm">
            <option value="">Any budget</option>{[20000, 30000, 40000, 50000, 60000].map((v) => <option key={v} value={v}>{formatCurrency(v, "AUD")}</option>)}
          </select>
        </label>
      </div>
      <div className="my-3 flex items-center justify-between gap-2 text-sm">
        <p aria-live="polite" className="text-slate">Showing {rows.length} of {filtered.length} matching programs ({programs.length} catalogued).</p>
        {(query || level || budget) && <button className="shrink-0 text-brand underline" onClick={() => { setQuery(""); setLevel(""); setBudget(""); setLimit(60); }}>Clear filters</button>}
      </div>
      {rows.length === 0 && <p className="mb-4 rounded-lg border border-dashed border-line p-4 text-sm text-slate">No matching programs. Try a wider budget or another degree level.</p>}

      <div className="overflow-x-auto rounded-xl border border-line" tabIndex={0} aria-label="Scrollable course comparison">
        <table className="w-full min-w-[40rem] border-collapse text-left">
          <caption className="sr-only">
            {subjectName} programs for international students at Australian
            universities, with university, degree level, duration, annual
            international tuition, and IELTS requirement, sorted by tuition.
          </caption>
          <thead>
            <tr className="bg-mist font-utility text-xs font-semibold tracking-wide text-slate uppercase">
              <th scope="col" className="px-3 py-2.5">University</th>
              <th scope="col" className="px-3 py-2.5">Program</th>
              <th scope="col" className="px-3 py-2.5">Level</th>
              <th scope="col" className="px-3 py-2.5 whitespace-nowrap">Duration</th>
              <th scope="col" className="px-3 py-2.5 whitespace-nowrap">Tuition / yr</th>
              <th scope="col" className="px-3 py-2.5">IELTS</th>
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
                    href={`/universities/${p.universitySlug}`}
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
                      href={`/universities/${p.universitySlug}/programs/${p.slug}`}
                      className="text-ink hover:text-status-open hover:underline"
                    >
                      {p.name}
                    </Link>
                  ) : (
                    <Link href={`/universities/${p.universitySlug}#programs`} className="text-ink hover:text-brand hover:underline">{p.name}<span className="block text-xs text-slate">University catalogue</span></Link>
                  )}
                  {standaloneUnconfirmed(p.id) && <span className="mt-1 block text-xs text-slate">{STANDALONE_UNCONFIRMED_LABEL}</span>}
                </td>
                <td className="px-3 py-3 text-slate">{p.degreeLevel ?? "—"}</td>
                <td className="px-3 py-3 whitespace-nowrap text-slate">
                  {formatDuration(p.durationYears)}
                </td>
                <td className="px-3 py-3 whitespace-nowrap font-utility font-medium text-status-open">
                  {p.tuition != null
                    ? `${formatTuitionRange(p.tuition, p.tuitionMax, p.currency)}`
                    : "—"}
                </td>
                <td className="px-3 py-3 font-utility text-slate">
                  {p.ielts != null ? p.ielts.toFixed(1) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {capped && <button type="button" onClick={() => setLimit((n) => n + 60)} className="mt-3 w-full rounded-lg border border-line bg-paper px-4 py-3 text-sm font-semibold text-brand">Show more programs ({sorted.length - rows.length} remaining)</button>}
      <p className="mt-2 font-body text-xs text-slate">
        Figures are approximate, drawn from this site&rsquo;s database and each
        program&rsquo;s official course page, and change annually. A dash means
        the figure is not published at program level.
      </p>
    </section>
  );
}
