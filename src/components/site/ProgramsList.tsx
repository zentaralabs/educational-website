"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PublicProgramListRow } from "@/lib/queries/public-programs";
import { formatTuitionRange } from "@/lib/format";
import { needsInternationalConfirmation, standaloneUnconfirmed, STANDALONE_UNCONFIRMED_LABEL } from "@/lib/course-registration";

function formatDuration(years: number | null): string | null {
  if (years == null || years <= 0) return null;
  const isWholeOrHalf = Math.abs(years * 2 - Math.round(years * 2)) < 0.01;
  if (isWholeOrHalf && years >= 1) {
    const v = Math.round(years * 2) / 2;
    return `${v} year${v === 1 ? "" : "s"}`;
  }
  return `${Math.round(years * 12)} months`;
}

const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");

/** A saved source link is shown only when its last path segment clearly names
 * this course. Many saved links point at a parent degree or a sibling award
 * (about a quarter of the merged rows checked), and a wrong "Official page"
 * link is worse than none. */
function linkNamesThisCourse(url: string | null, name: string, slug: string): boolean {
  if (!url) return false;
  if (!/^https?:\/\//i.test(url)) return false;
  const last = norm(url.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() ?? "");
  if (last.length < 6) return false;
  const n = norm(name), sl = norm(slug);
  return last === n || last === sl;
}

const PAGE_SIZE = 10;

export function ProgramsList({
  programs,
  universitySlug,
  providerWebsite,
  countryCode,
}: {
  programs: PublicProgramListRow[];
  universitySlug: string;
  providerWebsite?: string | null;
  countryCode?: string | null;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return programs;
    return programs.filter((p) =>
      [p.name, p.degree_level?.name, p.subject?.name]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(q)),
    );
  }, [programs, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  // Every program keeps a real <Link> in the DOM at all times so crawlers can
  // find and follow every program page, even though only the current
  // page/search result is visible to a person. Pagination and search here are
  // a client-side view filter, not a way to hide links from the crawl graph.
  const filteredIds = useMemo(() => new Set(filtered.map((p) => p.id)), [filtered]);
  const pageIds = useMemo(() => new Set(pageItems.map((p) => p.id)), [pageItems]);

  if (programs.length === 0) return null;

  return (
    <div className="mt-4">
      {programs.some((p) => !p.has_own_page) && (
        <p className="mb-3 text-sm text-slate">
          Course guides open on this site. Catalogue entries link to the provider where a matching course page is available; confirm current availability before applying.
        </p>
      )}
      {programs.length > PAGE_SIZE && (
        <input
          type="search"
          aria-label="Search courses by name, level or subject"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder={`Search ${programs.length} programs by name, level, or subject…`}
          className="mb-3 w-full rounded-md border border-ink/20 px-3 py-2 font-body text-sm text-ink placeholder:text-slate/60 transition-colors duration-150 focus:border-status-open focus:outline-none"
        />
      )}

      <p className="mb-3 text-xs text-slate" aria-live="polite" aria-atomic="true">
        {filtered.length} of {programs.length} courses
      </p>

      {filtered.length === 0 && (
        <p className="rounded-md border border-ink/10 px-4 py-6 text-center font-body text-sm text-slate">
          No programs match &ldquo;{query}&rdquo;.
        </p>
      )}

      <div className="flex flex-col gap-2" hidden={filtered.length === 0}>
        {programs.map((p) => {
          const hidden = !(filteredIds.has(p.id) && pageIds.has(p.id));
          const unconfirmed = standaloneUnconfirmed(p.id);
          const label = (
            <div className="min-w-0">
              <p className="break-words text-ink">{p.name}</p>
              <p className="mt-0.5 break-words font-utility text-xs text-slate">
                {[p.degree_level?.name, p.subject?.name].filter(Boolean).join(" · ")}
              </p>
              {unconfirmed ? <p className="mt-1 text-xs text-slate">{STANDALONE_UNCONFIRMED_LABEL}</p> : needsInternationalConfirmation(countryCode, p.tuition_international, p.cricos_code) && <p className="mt-1 text-xs text-slate">International entry not confirmed</p>}
            </div>
          );
          const facts = unconfirmed ? "" : [
            formatDuration(p.duration_years),
            p.tuition_international != null
              ? `Tuition ${formatTuitionRange(p.tuition_international, p.tuition_international_max, p.currency ?? "AUD")} (international)`
              : null,
          ].filter(Boolean).join(" · ");
          // Do not treat unknown, short-course or unconfirmed prices as annual quotes.
          const annualFee = !unconfirmed && countryCode === "AU" && p.currency === "AUD"
            && p.duration_years != null && Number.isFinite(p.duration_years) && p.duration_years >= 1
            && p.tuition_international != null && Number.isFinite(p.tuition_international) && p.tuition_international > 0
            && (p.tuition_international_max == null || (Number.isFinite(p.tuition_international_max) && p.tuition_international_max >= p.tuition_international))
            && linkNamesThisCourse(p.source_url, p.name, p.slug);
          const standaloneFacts = unconfirmed ? "" : [
            Number.isFinite(p.duration_years) ? formatDuration(p.duration_years) : null,
            annualFee ? `Listed international tuition ${formatTuitionRange(p.tuition_international, p.tuition_international_max, "AUD")}/year` : null,
          ].filter(Boolean).join(" · ");
          // Merged into this list (migration 0040): no page of our own yet, so
          // the row points at the course on the university's own site.
          if (!p.has_own_page) {
            const official = linkNamesThisCourse(p.source_url, p.name, p.slug) ? p.source_url : null;
            const provider = providerWebsite && /^https?:\/\//i.test(providerWebsite) ? providerWebsite : null;
            const destination = official ?? provider;
            return (
              <div
                key={p.id}
                hidden={hidden}
                className="flex flex-col gap-3 rounded-md border border-ink/10 bg-paper px-3 py-3 text-sm sm:flex-row sm:items-start sm:justify-between"
                style={{ borderLeftWidth: 3, borderLeftColor: "var(--color-line)" }}
              >
                <div className="min-w-0">
                  <p className="mb-1 font-utility text-[10px] font-semibold uppercase tracking-wide text-slate">Catalogue entry</p>
                  {label}
                  {p.blurb && (
                    <p className="mt-1.5 line-clamp-2 font-body text-xs leading-relaxed text-slate">{p.blurb}</p>
                  )}
                  {facts && <p className="mt-1 font-utility text-xs text-slate">{facts} · confirm with provider</p>}
                  {!official && <p className="mt-1 text-xs text-slate">Current course availability not verified.</p>}
                </div>
                {destination && (
                  <a
                    href={destination}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="w-fit shrink-0 rounded-md border border-line bg-mist/40 px-3 py-2 text-xs font-semibold text-status-open underline-offset-2 hover:underline"
                  >
                    {official ? "Official course page ↗" : "Find on provider site ↗"}
                  </a>
                )}
              </div>
            );
          }
          return (
            <Link
              key={p.id}
              href={`/universities/${universitySlug}/programs/${p.slug}`}
              hidden={hidden}
              className="group flex items-center justify-between gap-4 rounded-md border border-ink/10 bg-paper py-3 pr-3 pl-3 text-sm transition-colors duration-150 hover:border-status-open/60 hover:bg-ink/[0.015]"
              style={{ borderLeftWidth: 3, borderLeftColor: "var(--color-status-open)" }}
            >
              <div className="min-w-0 flex-1">
                {label}
                {standaloneFacts && <p className="mt-1 break-words font-utility text-xs text-slate">{standaloneFacts}{annualFee && " · confirm with provider"}</p>}
              </div>
              <span
                aria-hidden="true"
                className="flex-shrink-0 text-slate transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-status-open"
              >
                →
              </span>
            </Link>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="mt-3 flex items-center justify-between">
          {currentPage > 1 ? (
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              className="rounded-md border border-ink/20 px-3 py-1.5 font-body text-sm text-ink transition-colors duration-150 hover:border-status-open"
            >
              ← Previous
            </button>
          ) : (
            <span />
          )}

          <span className="font-utility text-xs text-slate">
            Page {currentPage} of {totalPages}
          </span>

          {currentPage < totalPages ? (
            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              className="rounded-md border border-ink/20 px-3 py-1.5 font-body text-sm text-ink transition-colors duration-150 hover:border-status-open"
            >
              Next →
            </button>
          ) : (
            <span />
          )}
        </div>
      )}
    </div>
  );
}
