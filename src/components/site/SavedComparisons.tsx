"use client";

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";

type Pair = { href: string; title: string; universities: string[] };
type Written = { href: string; title: string; excerpt: string | null };

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
const TOP_PAIRS = 8;
const TOP_ARTICLES = 4;

function normalized(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

function initials(name: string) {
  return normalized(name).split(" ")
    .filter(word => word && word !== "of" && word !== "the" && word !== "and")
    .map(word => word[0]).join("");
}

function PairList({ items }: { items: Pair[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map(pair => (
        <li key={pair.href}>
          <Link prefetch={false} href={pair.href}
            className="flex h-full min-h-12 items-center rounded-xl border border-line bg-mist px-4 py-2.5 font-body text-sm font-medium text-ink hover:border-status-open/50 hover:underline">
            {pair.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Articles({ items }: { items: Written[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map(item => (
        <li key={item.href} className="rounded-xl border border-line px-4 py-3">
          <Link href={item.href} prefetch={false} className="group block">
            <h4 className="font-display text-lg font-semibold text-ink group-hover:underline">{item.title}</h4>
            {item.excerpt && <p className="mt-1 font-body text-sm text-slate">{item.excerpt}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Search only the already-rendered comparison catalogue. Native disclosure
 * keeps every URL in initial HTML and usable without JavaScript. */
export function SavedComparisons({ pairs, articles }: { pairs: Pair[]; articles: Written[] }) {
  const [query, setQuery] = useState("");
  const ready = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const inputId = useId();
  const headingId = useId();
  const tokens = normalized(query).split(" ").filter(Boolean);
  const matches = (text: string) => tokens.every(token => normalized(text).includes(token));
  const visiblePairs = pairs.filter(pair => matches(
    `${pair.title} ${pair.href} ${pair.universities.map(initials).join(" ")}`
  ));
  const visibleArticles = articles.filter(article => matches(`${article.title} ${article.href} ${article.excerpt ?? ""}`));
  const total = pairs.length + articles.length;
  const resultCount = visiblePairs.length + visibleArticles.length;
  const summaryClass = "cursor-pointer rounded-lg border border-line bg-paper px-4 py-3 text-center font-body text-sm font-semibold text-status-open hover:border-status-open/50";
  return (
    <section className="mt-10" aria-labelledby={headingId} id="saved-comparisons">
      <h2 id={headingId} className="font-display text-xl font-semibold text-ink">Browse existing comparisons</h2>
      <p className="mt-1 text-sm text-slate">Find a ready-made university comparison or read a written guide.</p>
      <div className="mt-4 rounded-xl border border-line bg-mist p-3 sm:p-4">
        <label htmlFor={inputId} className="block text-sm font-semibold text-ink">Search existing comparisons</label>
        <div className="mt-2 flex items-center gap-2">
          <input type="search" id={inputId} value={query} onChange={event => setQuery(event.target.value)}
            placeholder="University name, e.g. Monash" disabled={!ready}
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink placeholder:text-slate disabled:opacity-70" />
          {query && <button type="button" onClick={() => setQuery("")} className="min-h-11 shrink-0 rounded-lg border border-line bg-paper px-3 text-sm font-semibold text-status-open">Clear</button>}
        </div>
        <p role="status" aria-live="polite" className="mt-2 text-sm text-slate">{resultCount} of {total} comparisons match</p>
        {!ready && <p className="mt-1 text-xs text-slate">Search requires JavaScript. Expand the lists below to browse every comparison.</p>}
      </div>

      {visiblePairs.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-3 font-display text-lg font-semibold text-ink">Popular head-to-heads <span className="font-body text-sm font-normal text-slate">({visiblePairs.length})</span></h3>
          <PairList items={visiblePairs.slice(0, TOP_PAIRS)} />
          {visiblePairs.length > TOP_PAIRS && (
            <details key={query} className="mt-3">
              <summary className={summaryClass}>View {visiblePairs.length - TOP_PAIRS} more head-to-heads</summary>
              <div className="mt-3"><PairList items={visiblePairs.slice(TOP_PAIRS)} /></div>
            </details>
          )}
        </div>
      )}

      {visibleArticles.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-3 font-display text-lg font-semibold text-ink">Written comparisons <span className="font-body text-sm font-normal text-slate">({visibleArticles.length})</span></h3>
          <Articles items={visibleArticles.slice(0, TOP_ARTICLES)} />
          {visibleArticles.length > TOP_ARTICLES && (
            <details key={query} className="mt-3">
              <summary className={summaryClass}>View {visibleArticles.length - TOP_ARTICLES} more written comparisons</summary>
              <div className="mt-3"><Articles items={visibleArticles.slice(TOP_ARTICLES)} /></div>
            </details>
          )}
        </div>
      )}
      {!resultCount && <p className="mt-4 rounded-xl border border-line p-4 text-sm text-slate">No matching comparisons. Try a different name or use the university picker above.</p>}
    </section>
  );
}
