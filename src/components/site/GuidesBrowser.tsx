"use client";

import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { PostCard } from "@/components/site/PostCard";

export type BrowserGuide = {
  slug: string;
  title: string;
  category: string;
  excerpt: string | null;
  created_at: string;
  country: { name: string } | null;
};

type Group = { key: string; label: string; blurb?: string };

// A guide is flagged "New" only if it is both genuinely recent and one of
// the few most-recently-added, so the badge stays meaningful once the
// library is no longer brand new.
const NEW_FOR_DAYS = 21;
const NEW_MAX_COUNT = 3;

function recentSlugs(guides: BrowserGuide[]): Set<string> {
  const cutoff = Date.now() - NEW_FOR_DAYS * 86_400_000;
  return new Set(
    guides
      .filter((g) => new Date(g.created_at).getTime() >= cutoff)
      .slice(0, NEW_MAX_COUNT)
      .map((g) => g.slug),
  );
}

const GROUP_INITIAL = 6;
const FOCUSED_INITIAL = 12;
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

function GuideCardGrid({ items, newSlugs }: {
  items: BrowserGuide[];
  newSlugs: Set<string>;
}) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {items.map((g) => (
        <PostCard
          key={g.slug}
          href={`/guides/${g.slug}`}
          eyebrow={g.country ? g.country.name : undefined}
          title={g.title}
          excerpt={g.excerpt}
          isNew={newSlugs.has(g.slug)}
          compact
          prefetch={false}
        />
      ))}
    </div>
  );
}

function GuideResults({ items, newSlugs, initial, label }: {
  items: BrowserGuide[];
  newSlugs: Set<string>;
  initial: number;
  label: string;
}) {
  const remaining = items.length - initial;

  return (
    <>
      <GuideCardGrid items={items.slice(0, initial)} newSlugs={newSlugs} />
      {remaining > 0 && (
        <details className="mt-3">
          <summary aria-label={`View ${remaining} more ${remaining === 1 ? "guide" : "guides"} in ${label}`} className="cursor-pointer rounded-lg border border-line bg-paper px-4 py-3 text-center font-body text-sm font-semibold text-status-open hover:border-status-open/50">
            View {remaining} more {remaining === 1 ? "guide" : "guides"}
          </summary>
          <div className="mt-3">
            <GuideCardGrid items={items.slice(initial)} newSlugs={newSlugs} />
          </div>
        </details>
      )}
    </>
  );
}

/**
 * Category browser: every guide URL renders in the initial HTML.
 * Native disclosure keeps large groups concise without hiding their
 * links from the no-JavaScript reader. Search still spans all categories.
 */
export function GuidesBrowser({
  guides,
  groups,
}: {
  guides: BrowserGuide[];
  groups: Group[];
}) {
  const [active, setActive] = useState<string>("all");
  const [query, setQuery] = useState("");
  const ready = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const tabsId = useId();

  const newSlugs = useMemo(() => recentSlugs(guides), [guides]);
  const q = query.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!q) return [];
    return guides.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        (g.excerpt ?? "").toLowerCase().includes(q),
    );
  }, [guides, q]);

  const countFor = (key: string) =>
    key === "all" ? guides.length : guides.filter((g) => g.category === key).length;

  const tabs = [{ key: "all", label: "All" }, ...groups.filter((g) => countFor(g.key) > 0)];

  return (
    <div id="guide-browser" className="mt-10">
      <label className="relative block">
        <span className="sr-only">Search guides</span>
        <input
          type="search"
          value={query}
          disabled={!ready}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search guides"
          className="min-h-11 w-full rounded-xl border border-line bg-paper px-4 py-2.5 font-body text-sm text-ink placeholder:text-slate focus-visible:border-status-open disabled:opacity-70"
        />
      </label>
      {!ready && <p className="mt-2 text-xs text-slate">Search and category selection require JavaScript. All guides are organised below and can be expanded without it.</p>}

      {q ? (
        <div className="mt-8">
          <p role="status" aria-live="polite" className="mb-4 font-body text-sm text-slate">
            {matches.length === 0
              ? `No guides match "${query.trim()}".`
              : `${matches.length} ${matches.length === 1 ? "guide" : "guides"} matching "${query.trim()}"`}
          </p>
          <GuideResults key={q} items={matches} newSlugs={newSlugs} initial={FOCUSED_INITIAL} label="search results" />
        </div>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Guide categories"
            className="mt-6 flex gap-4 overflow-x-auto border-b border-line px-1 sm:gap-6"
          >
            {tabs.map((tab, tabIndex) => {
              const selected = active === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  disabled={!ready}
                  id={`${tabsId}-tab-${tab.key}`}
                  aria-controls={`${tabsId}-panel`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onKeyDown={(event) => {
                    let next = tabIndex;
                    if (event.key === "ArrowRight") next = (tabIndex + 1) % tabs.length;
                    else if (event.key === "ArrowLeft") next = (tabIndex - 1 + tabs.length) % tabs.length;
                    else if (event.key === "Home") next = 0;
                    else if (event.key === "End") next = tabs.length - 1;
                    else return;
                    event.preventDefault();
                    setActive(tabs[next].key);
                    document.getElementById(`${tabsId}-tab-${tabs[next].key}`)?.focus();
                  }}
                  onClick={() => setActive(tab.key)}
                  className={`-mb-px flex flex-shrink-0 items-center gap-2 border-b-2 py-3.5 font-body text-base font-medium whitespace-nowrap transition-colors duration-150 ${
                    selected
                      ? "border-status-open text-ink"
                      : "border-transparent text-slate hover:border-ink/20 hover:text-ink"
                  }`}
                >
                  {tab.label}
                  <span className="font-utility text-sm text-slate">{countFor(tab.key)}</span>
                </button>
              );
            })}
          </div>

          <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-tab-${active}`} className="mt-6 flex flex-col gap-8">
            {groups
              .filter((group) => active === "all" || active === group.key)
              .map((group) => {
                const items = guides.filter((g) => g.category === group.key);
                if (items.length === 0) return null;
                return (
                  <section key={group.key}>
                    <div className="mb-4 flex items-baseline gap-3 border-b border-line pb-2">
                      <h2 className="font-display text-xl font-semibold text-ink">{group.label}</h2>
                      <span className="font-utility text-xs text-slate">
                        {items.length} {items.length === 1 ? "guide" : "guides"}
                      </span>
                    </div>
                    {group.blurb && (
                      <p className="mb-5 font-body text-sm text-slate">{group.blurb}</p>
                    )}
                    <GuideResults
                      key={`${active}-${group.key}`}
                      items={items}
                      newSlugs={newSlugs}
                      initial={active === "all" ? GROUP_INITIAL : FOCUSED_INITIAL}
                      label={group.label}
                    />
                  </section>
                );
              })}
          </div>
        </>
      )}
    </div>
  );
}
