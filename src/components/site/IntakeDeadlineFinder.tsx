"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";

export type IntakeDeadlineGroup = {
  slug: string;
  name: string;
  rowCount: number;
  rows: ReactNode;
};

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function normalized(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

/** Filter complete university groups, not individual dates, so the university
 * name, degree level, date kind, notes and source remain together. All table
 * rows are provided as server-rendered JSX and visible without JavaScript. */
export function IntakeDeadlineFinder({
  intakeName, groups,
}: {
  intakeName: string;
  groups: IntakeDeadlineGroup[];
}) {
  const [query, setQuery] = useState("");
  const ready = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const inputId = useId();
  const tableLabel = useId();
  const tokens = normalized(query).split(" ").filter(Boolean);
  const results = groups.filter(group => {
    const fullName = normalized(group.name);
    const abbreviation = fullName.split(" ").filter(word => word !== "of" && word !== "the" && word !== "and")
      .map(word => word[0]).join("");
    const searchable = normalized(`${group.name} ${group.slug} ${abbreviation}`);
    return tokens.every(token => searchable.includes(token));
  });
  const rowCount = results.reduce((sum, group) => sum + group.rowCount, 0);

  return (
    <div>
      {groups.length > 0 && (
        <div className="mb-4 rounded-xl border border-line bg-mist p-3 sm:p-4">
          <label htmlFor={inputId} className="block font-body text-sm font-semibold text-ink">Find a university in this intake</label>
          <div className="mt-2 flex items-center gap-2">
            <input id={inputId} type="search" value={query}
              onChange={event => setQuery(event.target.value)}
              disabled={!ready}
              placeholder="Search university name"
              className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-ink placeholder:text-slate disabled:opacity-70" />
            {query && <button type="button" onClick={() => setQuery("")} className="min-h-11 shrink-0 rounded-lg border border-line bg-paper px-3 text-sm font-semibold text-brand">Clear search</button>}
          </div>
          <p aria-live="polite" role="status" className="mt-2 font-body text-sm text-slate">
            Showing {results.length} of {groups.length} universities · {rowCount} application {rowCount === 1 ? "date" : "dates"}
          </p>
          {!ready && <p className="mt-2 text-sm text-slate">Search requires JavaScript. All universities and dates are listed below.</p>}
        </div>
      )}
      <p id={tableLabel} className="mb-2 font-body text-xs text-slate sm:hidden">Scroll across the table to see dates, notes and source links.</p>
      <div className="overflow-x-auto rounded-xl border border-line" role="region" aria-label={`${intakeName} intake deadline table`} aria-describedby={tableLabel} tabIndex={0}>
        <table className="w-full min-w-[36rem] border-collapse text-left font-body text-sm">
          <caption className="sr-only">{intakeName} intake application deadlines by university</caption>
          <thead>
            <tr className="border-b border-line bg-mist">
              <th scope="col" className="px-3 py-2.5 font-semibold text-ink">University</th>
              <th scope="col" className="px-3 py-2.5 font-semibold text-ink">Level</th>
              <th scope="col" className="px-3 py-2.5 font-semibold text-ink">Apply by</th>
              <th scope="col" className="px-3 py-2.5 font-semibold text-ink">Last checked</th>
            </tr>
          </thead>
          {results.map((group) => (
            <tbody key={group.slug} data-university={group.slug} className="border-b border-line last:border-b-0">{group.rows}</tbody>
          ))}
        </table>
      </div>
      {groups.length > 0 && results.length === 0 && (
        <p className="mt-3 font-body text-sm text-slate">No universities match. Try a shorter name or clear the search.</p>
      )}
    </div>
  );
}
