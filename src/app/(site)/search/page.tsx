import Link from "next/link";
import { SearchBar } from "@/components/site/SearchBar";
import { searchSite } from "@/lib/queries/public-search";

export const metadata = {
  title: "Search",
  description:
    "Search universities, programs, guides, visa subclasses, and scholarships.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const results = q.trim()
    ? await searchSite(q)
    : {
        pages: [],
        universities: [],
        guides: [],
        programs: [],
        visas: [],
        scholarships: [],
        blogPosts: [],
        subjects: [],
        originCountries: [],
        cities: [],
      };
  const total =
    results.pages.length +
    results.universities.length +
    results.guides.length +
    results.programs.length +
    results.visas.length +
    results.scholarships.length +
    results.blogPosts.length +
    results.subjects.length +
    results.originCountries.length +
    results.cities.length;

  return (
    <main className="mx-auto w-full max-w-4xl px-5 pt-8 pb-16 sm:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
        Find your next step
      </h1>
      <p className="mt-2 font-body text-base text-slate">
        Search Australian universities, programs, visas, scholarships, and
        guides.
      </p>

      <div className="mt-4 max-w-2xl">
        <SearchBar key={q} defaultValue={q} autoFocus={!q.trim()} variant="pill" className="mt-0" placeholder="Try computer science, nursing, UNSW or visa 500" />
      </div>

      <div className="text-left">
      {q.trim() && (
        <p className="mt-6 font-body text-sm text-slate">
          Showing {total} selected result{total === 1 ? "" : "s"} for &ldquo;{q}&rdquo;
        </p>
      )}

      {results.subjects.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Fields of study
          </h2>
          <ul className="flex flex-col gap-3">
            {results.subjects.map((s) => (
              <li key={s.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={`/study/${s.slug}#compare-programs`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-mist p-4 hover:border-brand"
                >
                  <span><span className="block font-semibold text-ink">{s.name}</span><span className="mt-1 block text-sm text-slate">{s.programCount} catalogued programs at {s.universityCount} institutions</span></span>
                  <span className="shrink-0 text-sm font-medium text-brand">Explore →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.programs.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Programs
          </h2>
          <ul className="flex flex-col gap-3">
            {results.programs.map((p) => (
              <li key={p.id} className="border-b border-ink/10 pb-3">
                <Link
                  href={p.hasOwnPage ? `/universities/${p.universitySlug}/programs/${p.slug}` : `/universities/${p.universitySlug}#programs`}
                  className="font-body text-base font-medium text-ink hover:text-brand hover:underline"
                >
                  {p.name}
                </Link>
                <p className="mt-0.5 text-sm text-slate">
                  {p.universityName}
                  {p.subjectName && ` · ${p.subjectName}`}
                  <span className="ml-2 text-xs text-slate">{p.hasOwnPage ? "Course guide" : "University catalogue"}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.pages.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Tools &amp; pages
          </h2>
          <ul className="flex flex-col gap-3">
            {results.pages.map((p) => (
              <li key={p.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={p.href}
                  className="font-body text-base text-ink hover:underline"
                >
                  {p.name}
                </Link>
                <p className="mt-0.5 text-sm text-slate">{p.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.universities.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Universities
          </h2>
          <ul className="flex flex-col gap-3">
            {results.universities.map((u) => (
              <li key={u.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={`/universities/${u.slug}`}
                  className="font-body text-base text-ink hover:underline"
                >
                  {u.name}
                </Link>
                {u.city && (
                  <p className="mt-0.5 text-sm text-slate">{u.city}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.visas.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Visas
          </h2>
          <ul className="flex flex-col gap-3">
            {results.visas.map((v) => (
              <li key={v.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={`/visas/${v.slug}`}
                  className="font-body text-base text-ink hover:underline"
                >
                  {v.name}
                </Link>
                <p className="mt-0.5 text-sm text-slate">Subclass {v.code}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.guides.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Guides
          </h2>
          <ul className="flex flex-col gap-3">
            {results.guides.map((g) => (
              <li key={g.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={`/guides/${g.slug}`}
                  className="font-body text-base text-ink hover:underline"
                >
                  {g.title}
                </Link>
                <p className="mt-0.5 text-sm text-slate">{g.category}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.scholarships.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Scholarships
          </h2>
          <ul className="flex flex-col gap-3">
            {results.scholarships.map((s) => (
              <li key={s.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={`/scholarships/${s.slug}`}
                  className="font-body text-base text-ink hover:underline"
                >
                  {s.name}
                </Link>
                <p className="mt-0.5 text-sm text-slate">{s.scope}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.blogPosts.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Blog
          </h2>
          <ul className="flex flex-col gap-3">
            {results.blogPosts.map((b) => (
              <li key={b.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={`/blog/${b.slug}`}
                  className="font-body text-base text-ink hover:underline"
                >
                  {b.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.originCountries.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Applying from
          </h2>
          <ul className="flex flex-col gap-3">
            {results.originCountries.map((c) => (
              <li key={c.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={`/international/${c.slug}`}
                  className="font-body text-base text-ink hover:underline"
                >
                  Study in Australia from {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.cities.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
            Cost of living
          </h2>
          <ul className="flex flex-col gap-3">
            {results.cities.map((c) => (
              <li key={c.slug} className="border-b border-ink/10 pb-3">
                <Link
                  href={`/cost-of-living/${c.slug}`}
                  className="font-body text-base text-ink hover:underline"
                >
                  {c.name}
                </Link>
                <p className="mt-0.5 text-sm text-slate">{c.state}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {q.trim() && total === 0 && (
        <p className="mt-8 font-body text-sm text-slate">
          No results. Try a shorter course name, or browse{" "}
          <Link href="/study" className="underline">fields of study</Link>, the{" "}
          <Link href="/deadlines" className="underline">
            deadline calendar
          </Link>{" "}
          or{" "}
          <Link href="/guides" className="underline">
            guides
          </Link>{" "}
          directly.
        </p>
      )}
      </div>
    </main>
  );
}
