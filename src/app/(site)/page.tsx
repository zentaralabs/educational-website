import Link from "next/link";
import { EmailSignupForm } from "@/components/site/EmailSignupForm";
import { PostCard } from "@/components/site/PostCard";
import { SearchBar } from "@/components/site/SearchBar";
import { StudentTypeToggle } from "@/components/site/StudentTypeToggle";
import { WhyTrust } from "@/components/site/WhyTrust";
import {
  BarsIcon,
  BookIcon,
  BuildingIcon,
  CalculatorIcon,
  CalendarIcon,
  CheckBadgeIcon,
  CoinIcon,
  GlobeIcon,
  PassportIcon,
} from "@/components/site/icons";
import { deadlineBadgeStatus, formatDeadlineDate } from "@/lib/deadline-status";
import { formatCurrency } from "@/lib/format";
import { listRecentBlogPosts } from "@/lib/queries/public-blog-posts";
import { listPublicCountries } from "@/lib/queries/public-countries";
import { listUpcomingDeadlines } from "@/lib/queries/public-deadlines";
import { listRecentGuides } from "@/lib/queries/public-guides";
import {
  isFreshForHomepage,
  listLatestPolicyUpdate,
} from "@/lib/queries/public-policy-updates";
import { getHomepageStats } from "@/lib/queries/public-stats";
import { listFeaturedUniversities } from "@/lib/queries/public-universities";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site-config";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

/**
 * WebSite + SearchAction: the Google sitelinks search box. Keep the @id
 * stable so page-level schema can reference #organization / #website.
 */
const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  publisher: { "@id": `${SITE_URL}/#organization` },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Study in Australia: Universities, Costs & Visas",
  description: SITE_DESCRIPTION,
  path: "/",
  type: "website",
});

// Task grid. The first six are the icon tiles; the last two run as text
// links below it. Every href here also lives in the header nav or footer.
const PRIMARY_TASKS = [
  { label: "Browse universities", href: "/universities", desc: "Every Australian university, by state, cost and entry.", Icon: BuildingIcon },
  { label: "Application deadlines", href: "/deadlines", desc: "Apply-by dates for every intake.", Icon: CalendarIcon },
  { label: "Compare universities", href: "/compare/universities", desc: "Tuition, selectivity and entry, side by side.", Icon: BarsIcon },
  { label: "Find scholarships", href: "/scholarships", desc: "Funding you can actually apply for.", Icon: CoinIcon },
  { label: "Visa pathways", href: "/visas", desc: "Student, graduate and skilled subclasses.", Icon: PassportIcon },
  { label: "Cost calculator", href: "/cost-calculator", desc: "Tuition, rent, visa and flights for your degree.", Icon: CalculatorIcon },
];

// Each entry is a distinct visitor goal, not a promise of visa eligibility or jobs.
const JOURNEYS = [
  {
    title: "Study in Australia",
    description: "Find a course, compare universities and plan your application.",
    href: "/universities",
    action: "Explore universities",
    links: [
      { label: "Scholarships", href: "/scholarships" },
      { label: "Intake deadlines", href: "/deadlines" },
    ],
    Icon: BookIcon,
    accent: "border-t-brand",
    iconStyle: "bg-brand/10 text-brand",
  },
  {
    title: "Work & career pathways",
    description: "Explore skilled occupations, qualifications and assessment pathways.",
    href: "/occupations",
    action: "Explore occupations",
    links: [
      { label: "Skilled visa points", href: "/visas/points-calculator" },
      { label: "Invitation rounds", href: "/visas/invitation-rounds" },
    ],
    Icon: BarsIcon,
    accent: "border-t-teal",
    iconStyle: "bg-teal/15 text-ink",
  },
  {
    title: "Australian visas",
    description: "Understand student, graduate, skilled and other visa options.",
    href: "/visas",
    action: "Browse visa types",
    links: [
      { label: "Policy updates", href: "/updates" },
      { label: "Step-by-step guides", href: "/guides" },
    ],
    Icon: PassportIcon,
    accent: "border-t-sun",
    iconStyle: "bg-sun/20 text-ink",
  },
];

const SECONDARY_TASKS = [
  { label: "Browse courses by subject", href: "/study", Icon: BookIcon },
  { label: "Applying from a specific country", href: "/international", Icon: GlobeIcon },
];

const POPULAR = [
  { label: "February 2027 intake deadlines", href: "/deadlines/february-2027-intake" },
  { label: "July 2027 intake deadlines", href: "/deadlines/july-2027-intake" },
  {
    label: "Most affordable universities",
    href: "/best/affordable-australian-universities-for-international-students",
  },
  {
    label: "Regional universities for skilled migration",
    href: "/best/regional-australian-universities-for-skilled-migration",
  },
  {
    label: "Universities with no application fee",
    href: "/best/australian-universities-with-no-application-fee",
  },
  {
    label: "Universities with automatic scholarships",
    href: "/best/australian-universities-with-automatic-scholarships",
  },
  { label: "Applying from Nepal", href: "/international/nepal" },
  { label: "Applying from India", href: "/international/india" },
];

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86_400_000);
}

const sectionTitleClass = "section-title font-display text-2xl font-semibold text-ink text-balance sm:text-[1.75rem]";
const moreLinkClass =
  "font-body text-sm font-medium text-status-open underline underline-offset-2 whitespace-nowrap";
const thClass =
  "px-4 py-3 font-utility text-xs font-semibold tracking-wide text-brand uppercase";

export default async function Home() {
  const [
    stats,
    countries,
    featured,
    upcoming,
    recentGuides,
    recentPosts,
    latestUpdate,
  ] = await Promise.all([
    getHomepageStats(),
    listPublicCountries(),
    listFeaturedUniversities(6),
    listUpcomingDeadlines(6),
    listRecentGuides(4),
    listRecentBlogPosts(4),
    listLatestPolicyUpdate(),
  ]);

  // Only surface a genuinely recent change; a stale "latest update" in the
  // hero undercuts the point of the feature. /updates keeps the full list.
  const heroUpdate =
    latestUpdate && isFreshForHomepage(latestUpdate) ? latestUpdate : null;
  const roundedCourses = Math.floor(stats.programCount / 100) * 100;

  return (
    <main className="w-full">
      <JsonLd data={websiteJsonLd} />

      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">

          {/* Australia-first positioning and a clear next step for each visitor. */}
          <section aria-labelledby="home-title" className="relative overflow-hidden rounded-[1.5rem] border border-line bg-gradient-to-br from-mist via-paper to-teal/10 px-5 py-5 sm:px-7 sm:py-6 lg:px-8 lg:py-7">
            <div className="relative grid items-center gap-4 lg:grid-cols-[1.08fr_0.92fr] lg:gap-8">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-paper px-3 py-1 font-utility text-xs font-semibold tracking-wide text-brand uppercase">
                  <GlobeIcon className="h-4 w-4" /> Australia
                  <span className="font-body font-medium normal-case tracking-normal text-slate">· Independent guide</span>
                </p>
                <h1 id="home-title" className="mt-3 max-w-xl font-display text-[2rem] leading-[1.08] font-semibold tracking-tight text-ink text-balance sm:text-4xl lg:text-[2.8rem]">
                  Study, work &amp; visas in <span className="text-brand">Australia.</span>
                </h1>
                <p className="mt-3 max-w-lg font-body text-base leading-relaxed text-slate">
                  Compare universities and costs, explore skilled careers, and understand visa requirements with information you can check at the source.
                </p>
                <p className="mt-3 flex items-center gap-2 font-body text-sm font-medium text-ink">
                  <CheckBadgeIcon className="h-5 w-5 text-status-open" />
                  Independent information. No paid rankings.
                </p>
              </div>

              <nav aria-label="Quick pathways" className="grid grid-cols-3 gap-2 lg:hidden">
                {[
                  { label: "Study", href: "/universities" },
                  { label: "Work", href: "/occupations" },
                  { label: "Visas", href: "/visas" },
                ].map((path) => (
                  <Link key={path.href} href={path.href} prefetch={false} className="flex min-h-11 items-center justify-center rounded-lg border border-line bg-paper font-body text-sm font-semibold text-brand hover:underline">
                    {path.label} →
                  </Link>
                ))}
              </nav>

              <div className="min-w-0 rounded-xl border border-line bg-paper p-4 shadow-card sm:p-5">
                <p className="font-display text-xl font-semibold text-ink">What are you looking for?</p>
                <p className="mt-1 font-body text-sm text-slate">Search Australian universities, courses, visas and scholarships.</p>
                <SearchBar className="mt-3" variant="pill" placeholder="Search courses, visas and more" />
                <p className="mt-3 font-body text-xs text-slate">Not sure where to start? Choose your pathway below.</p>
              </div>
            </div>
          </section>

          {/* The first three paths are links, not new routes or client requests. */}
          <section aria-labelledby="journeys-title" className="mt-5 sm:mt-6">
            <h2 id="journeys-title" className="font-display text-xl font-semibold text-ink sm:text-2xl">Choose your pathway</h2>
            <ul className="mt-3 grid gap-3 md:grid-cols-3">
              {JOURNEYS.map(({ title, description, href, action, links, Icon, accent, iconStyle }) => (
                <li key={href} className={`flex min-w-0 flex-col rounded-xl border border-line border-t-[3px] ${accent} bg-paper p-4 shadow-card sm:p-5`}>
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${iconStyle}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-display text-lg leading-snug font-semibold text-ink">{title}</h3>
                  </div>
                  <p className="mt-3 flex-1 font-body text-sm leading-relaxed text-slate">{description}</p>
                  <Link href={href} prefetch={false} className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg bg-ink px-3 py-2 text-center font-body text-sm font-semibold text-paper hover:bg-brand transition-colors">
                    {action} →
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-x-4 border-t border-line pt-2">
                    {links.map((link) => (
                      <Link key={link.href} href={link.href} prefetch={false} className="inline-flex min-h-9 items-center font-body text-xs font-medium text-slate underline underline-offset-3 hover:text-ink">
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-mist px-4 py-3">
              <div className="min-w-0">
                <p className="font-body text-sm font-semibold text-ink">Planning to study?</p>
                <p className="font-body text-xs text-slate">Personalize fees and entry information.</p>
              </div>
              <StudentTypeToggle />
              <Link href="/quiz" prefetch={false} className="inline-flex min-h-10 items-center font-body text-sm font-semibold text-brand underline underline-offset-4">
                Find matching courses →
              </Link>
            </div>
          </section>

          {heroUpdate && (
            <Link
              href="/updates"
              prefetch={false}
              className="mt-5 flex items-center gap-2.5 rounded-xl border border-line bg-mist px-4 py-3 text-left hover:border-brand/40"
            >
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-status-pending" />
              <span className="min-w-0 flex-1 font-body text-sm text-ink">
                <span className="mr-2 font-utility text-xs font-semibold tracking-wide text-slate uppercase">Policy update</span>
                {heroUpdate.title}
              </span>
              <span aria-hidden="true" className="shrink-0 font-utility text-xs text-slate">
                {new Date(heroUpdate.announced_date).toLocaleDateString("en-AU", { day: "numeric", month: "short" })} →
              </span>
            </Link>
          )}

          {/* POPULAR RIGHT NOW — quick jumps, sits under the search */}
          <section className="mt-7 sm:mt-8">
            <div className="rounded-2xl border border-line bg-paper p-6 sm:p-8">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="font-utility text-[0.8rem] font-semibold tracking-wide text-brand uppercase">
                  Plan your next step
                </h2>
                <Link href="/best" className={moreLinkClass}>
                  Browse all shortlists &rarr;
                </Link>
              </div>
              <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
                {POPULAR.slice(0, 6).map((p) => (
                  <li key={p.href} className="border-t border-line/70 first:border-t-0 sm:[&:nth-child(2)]:border-t-0 lg:[&:nth-child(3)]:border-t-0">
                    <Link
                      href={p.href}
                      className="block py-2.5 font-body text-[0.95rem] font-medium text-ink transition-colors hover:text-brand"
                    >
                      {p.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* NEXT DEADLINES — the flagship data, always open */}
          {upcoming.length > 0 && (
            <section className="scroll-reveal mt-16">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className={sectionTitleClass}>Next application deadlines</h2>
                <Link href="/deadlines" className={moreLinkClass}>
                  Full calendar &rarr;
                </Link>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-line">
                <table className="w-full min-w-[36rem] border-collapse text-left">
<caption className="sr-only">Next application deadlines for international students, by university and intake</caption>
                  <thead>
                    <tr className="bg-brand/10">
                      <th scope="col" className={thClass}>University</th>
                      <th scope="col" className={thClass}>Intake</th>
                      <th scope="col" className={thClass}>Apply by</th>
                      <th scope="col" className={thClass}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcoming.map((d) => {
                      const rolling =
                        d.is_rolling ||
                        deadlineBadgeStatus(d.deadline_date, d.is_rolling) ===
                          "open";
                      const days = daysUntil(d.deadline_date);
                      const soon = !rolling && days <= 21;
                      return (
                        <tr key={d.id} className="border-t border-line">
                          <td className="px-4 py-3">
                            <Link
                              href={`/universities/${d.university?.slug}`}
                              className="font-body text-sm font-semibold text-ink hover:underline"
                            >
                              {d.university?.name}
                            </Link>
                          </td>
                          <td className="px-4 py-3 font-body text-sm text-ink/75">
                            {d.deadline_type?.name}
                            {d.degree_level ? ` · ${d.degree_level.name}` : ""}
                          </td>
                          <td className="px-4 py-3 font-utility text-sm text-ink/75">
                            {rolling
                              ? "Rolling"
                              : formatDeadlineDate(d.deadline_date, d.date_kind)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-utility text-xs font-semibold ${
                                rolling
                                  ? "bg-status-open/10 text-status-open"
                                  : soon
                                    ? "border border-status-pending/30 bg-status-pending/10 text-status-pending"
                                    : "bg-mist text-slate"
                              }`}
                            >
                              {rolling
                                ? "Accepting now"
                                : soon
                                  ? `Closing in ${days}d`
                                  : "Upcoming"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 font-utility text-xs text-slate">
                Firm closing dates a university publishes. Each row links to
                that university&rsquo;s page and the source it came from.
              </p>

              <div className="mt-4 rounded-2xl border border-line bg-mist p-5 sm:p-6">
                <p className="mb-3 font-body text-sm font-medium text-ink">
                  Want to know when a deadline or visa rule changes? Leave
                  your email &mdash; no spam, unsubscribe anytime.
                </p>
                <EmailSignupForm source="homepage-deadlines" />
              </div>
            </section>
          )}

          {/* START HERE */}
          <section className="scroll-reveal mt-16">
            <div className="rounded-2xl bg-gradient-to-br from-brand/10 via-teal/10 to-sun/15 p-6 sm:p-8">
              <h2 className={sectionTitleClass}>Useful planning tools</h2>
              <ul className="task-list mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PRIMARY_TASKS.map(({ label, href, desc, Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="task-card group flex h-full flex-col gap-1 rounded-xl border border-line bg-paper p-4 shadow-card transition-all duration-150 hover:-translate-y-0.5"
                    >
                      <span className="task-icon"><Icon className="h-5 w-5" /></span>
                      <span className="mt-0.5 font-body text-[0.95rem] font-semibold text-ink group-hover:underline">
                        {label}
                      </span>
                      <span className="font-body text-sm text-slate">
                        {desc}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                {SECONDARY_TASKS.map(({ label, href, Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    className="inline-flex items-center gap-2 font-body text-sm font-semibold text-status-open"
                  >
                    <Icon className="h-4 w-4 text-slate" />
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* EXPLORE UNIVERSITIES */}
          {featured.length > 0 && (
            <section className="scroll-reveal mt-16">
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className={sectionTitleClass}>Explore universities</h2>
                <Link href="/compare/universities" className={moreLinkClass}>
                  Compare all
                </Link>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {featured.map((u) => (
                  <li key={u.slug}>
                    <Link
                      href={`/universities/${u.slug}`}
                      className="card card-hover card-accent group flex h-full flex-col gap-1.5 p-4"
                    >
                      <span className="font-body text-[0.98rem] font-semibold text-ink group-hover:underline">
                        {u.name}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-utility text-xs text-slate">
                        {u.city && <span>{u.city}</span>}
                        {u.tuition_international != null && (
                          <span className="text-status-open">
                            from{" "}
                            {formatCurrency(
                              u.tuition_international,
                              u.currency ?? "AUD",
                            )}
                            /yr
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* GUIDES + UPDATES */}
          {(recentGuides.length > 0 || recentPosts.length > 0) && (
            <section className="scroll-reveal mt-16 grid gap-8 sm:grid-cols-2">
              {recentGuides.length > 0 && (
                <div className="min-w-0">
                  <div className="mb-4 flex items-baseline justify-between gap-3">
                    <h2 className={sectionTitleClass}>From the guides</h2>
                    <Link href="/guides" className={moreLinkClass}>
                      All guides
                    </Link>
                  </div>
                  <div className="flex flex-col gap-3">
                    {recentGuides.map((g) => (
                      <PostCard
                        key={g.slug}
                        href={`/guides/${g.slug}`}
                        eyebrow={g.country ? g.country.name : undefined}
                        title={g.title}
                        excerpt={g.excerpt}
                      />
                    ))}
                  </div>
                </div>
              )}

              {recentPosts.length > 0 && (
                <div className="min-w-0">
                  <div className="mb-4 flex items-baseline justify-between gap-3">
                    <h2 className={sectionTitleClass}>Latest updates</h2>
                    <Link href="/blog" className={moreLinkClass}>
                      All posts
                    </Link>
                  </div>
                  <div className="flex flex-col gap-3">
                    {recentPosts.map((p) => (
                      <PostCard
                        key={p.slug}
                        href={`/blog/${p.slug}`}
                        eyebrow={
                          p.published_at
                            ? new Date(p.published_at).toLocaleDateString(
                                "en-AU",
                                { day: "numeric", month: "short", year: "numeric" },
                              )
                            : undefined
                        }
                        title={p.title}
                        excerpt={p.excerpt}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Site scale + country coverage */}
          <p className="mt-12 font-utility text-xs text-slate">
            {stats.universityCount.toLocaleString()} universities &middot;{" "}
            {roundedCourses.toLocaleString()}+ courses &middot;{" "}
            {stats.deadlineCount.toLocaleString()} sourced deadlines.{" "}
            {countries.length > 1 ? (
              <>
                Browse by country:{" "}
                {countries.map((c, i) => (
                  <span key={c.code}>
                    <Link
                      href={countries.length > 1 ? `/deadlines?country=${c.code}` : "/deadlines"}
                      className="underline underline-offset-2 hover:text-ink"
                    >
                      {c.name}
                    </Link>
                    {i < countries.length - 1 ? " · " : ""}
                  </span>
                ))}
              </>
            ) : (
              <>Currently focused on Australia.</>
            )}
          </p>

          <WhyTrust className="scroll-reveal mt-8" />
      </div>

    </main>
  );
}
