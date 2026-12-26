"use client";

import Link from "next/link";
import { useState } from "react";

export type CountryDirectoryEntry = {
  slug: string;
  name: string;
  code: string;
};

function FlatFlag({ code, compact = false }: { code: string; compact?: boolean }) {
  const normalized = code.toLowerCase();
  if (!/^[a-z]{2}$/.test(normalized)) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/flags/${normalized}.svg`} alt="" aria-hidden="true" width={36} height={27}
      loading={compact ? "eager" : "lazy"} decoding="async"
      className={`shrink-0 aspect-[4/3] object-contain rounded-[2px] border border-ink/10 bg-paper ${compact ? "w-6 h-[18px]" : "w-7 h-[21px] sm:w-9 sm:h-[27px]"}`} />
  );
}

const FEATURED_SLUGS = ["china", "india", "nepal", "vietnam", "bangladesh"];

export function CountryDirectory({ countries }: { countries: CountryDirectoryEntry[] }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = countries.filter((country) =>
    [country.name, country.slug.replaceAll("-", " "), country.code].some(
      (value) => value.toLowerCase().includes(term),
    ),
  );
  const featured = FEATURED_SLUGS.flatMap((slug) => {
    const country = countries.find((entry) => entry.slug === slug);
    return country ? [country] : [];
  });

  return (
    <section aria-labelledby="country-directory-heading" className="mt-7 sm:mt-9">
      <div className="rounded-2xl border border-line bg-paper p-4 shadow-card sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 id="country-directory-heading" className="font-display text-xl font-semibold text-ink">
              Find your country
            </h2>
            <p className="mt-1 text-sm text-slate">Choose the guide for where you are applying from.</p>
          </div>
          <div className="w-full sm:max-w-sm">
            <label htmlFor="country-search" className="sr-only">Search countries</label>
            <div className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-paper px-3 focus-within:border-status-open">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5 shrink-0 text-status-open">
                <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" strokeLinecap="round" />
              </svg>
              <input id="country-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your country…" autoComplete="off" className="min-w-0 flex-1 bg-transparent py-2 text-base text-ink placeholder:text-slate focus:outline-none" />
              {query && <button type="button" onClick={() => setQuery("")} className="shrink-0 rounded-md px-2 py-1 text-sm font-semibold text-status-open hover:underline">Clear</button>}
            </div>
          </div>
        </div>
        {!term && featured.length > 0 && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="font-utility text-xs font-semibold uppercase tracking-wide text-status-open">Featured guides</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {featured.map((country) => (
                <li key={country.slug}>
                  <Link href={`/international/${country.slug}`} prefetch={false} aria-label={`Study in Australia from ${country.name}`} className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-mist/40 px-3 py-2 text-sm font-semibold text-ink transition-colors hover:border-status-open/60 hover:bg-status-open/5">
                    <FlatFlag code={country.code} compact />
                    {country.name}
                    <span aria-hidden="true" className="text-status-open">↗</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-7 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-xl font-semibold text-ink">{term ? "Search results" : "All countries"}</h3>
        <p role="status" aria-live="polite" className="font-utility text-xs text-slate">
          {matches.length} {matches.length === 1 ? "guide" : "guides"}{term ? ` of ${countries.length}` : " · A–Z"}
        </p>
      </div>
      {matches.length > 0 ? (
        <ul className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {matches.map((country) => (
            <li key={country.slug}>
              <Link
                href={`/international/${country.slug}`}
                prefetch={false}
                aria-label={`Study in Australia from ${country.name}`}
                className="group flex h-full min-h-[64px] items-center gap-2 rounded-xl border border-line bg-paper p-2.5 sm:min-h-[92px] sm:gap-3 sm:p-4 shadow-card transition-colors hover:border-status-open/60 hover:bg-status-open/5"
              >
                <FlatFlag code={country.code} />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-semibold leading-tight text-ink group-hover:underline sm:text-lg">{country.name}</span>
                  <span className="mt-1 hidden text-sm leading-snug text-slate sm:block">Application guide</span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-sm font-semibold text-status-open sm:text-lg">→</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-3 rounded-xl border border-line bg-mist/30 p-6 text-center">
          <p className="font-semibold text-ink">No country guide matches your search.</p>
          <p className="mt-1 text-sm text-slate">Try a different country name, or use our general application guides below.</p>
          <button type="button" onClick={() => setQuery("")} className="mt-3 rounded-md border border-status-open/40 px-4 py-2 text-sm font-semibold text-status-open hover:bg-paper">Show all countries</button>
        </div>
      )}
    </section>
  );
}
