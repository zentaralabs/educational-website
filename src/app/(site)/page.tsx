import Link from "next/link";
import { EmailSignupForm } from "@/components/site/EmailSignupForm";
import { SearchBar } from "@/components/site/SearchBar";
import { StudentTypeToggle } from "@/components/site/StudentTypeToggle";
import { WhyTrust } from "@/components/site/WhyTrust";
import { PHOTO_CREDITS } from "@/lib/photo-credits";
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
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site-config";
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
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
  type: "website",
});

// Task grid. The first six are the icon tiles; the last two run as text
// links below it. Every href here also lives in the header nav or footer.
const PRIMARY_TASKS = [
  { label: "Browse universities", href: "/universities", desc: "By location and listed entry details.", Icon: BuildingIcon },
  { label: "Application deadlines", href: "/deadlines", desc: "Published intake closing dates.", Icon: CalendarIcon },
  { label: "Compare universities", href: "/compare/universities", desc: "Compare listed costs and entry.", Icon: BarsIcon },
  { label: "Find scholarships", href: "/scholarships", desc: "Explore funding and eligibility.", Icon: CoinIcon },
  { label: "Visa pathways", href: "/visas", desc: "Explore visa requirements.", Icon: PassportIcon },
  { label: "Cost calculator", href: "/cost-calculator", desc: "Estimate your study budget.", Icon: CalculatorIcon },
];

// Each entry is a distinct visitor goal, not a promise of visa eligibility or jobs.
const JOURNEYS = [
  {
    title: "Study in Australia",
    description: "Find courses and plan your application.",
    tone: "bg-[#edf5ee] border-[#cfdfd1]",
    iconTone: "bg-white/80 text-[#35674b]",
    href: "/universities",
    action: "Explore universities",
    links: [
      { label: "Scholarships", href: "/scholarships" },
      { label: "Intake deadlines", href: "/deadlines" },
    ],
    Icon: BookIcon,
  },
  {
    title: "Work & career pathways",
    description: "Explore occupations and qualifications.",
    tone: "bg-[#eef2fa] border-[#d5def0]",
    iconTone: "bg-white/80 text-[#344d78]",
    href: "/occupations",
    action: "Explore occupations",
    links: [
      { label: "Skilled visa points", href: "/visas/points-calculator" },
      { label: "Invitation rounds", href: "/visas/invitation-rounds" },
    ],
    Icon: BarsIcon,
  },
  {
    title: "Australian visas",
    description: "Understand visa options and requirements.",
    tone: "bg-[#f5f1e7] border-[#e5ddc8]",
    iconTone: "bg-white/80 text-[#85652d]",
    href: "/visas",
    action: "Browse visa types",
    links: [
      { label: "Policy updates", href: "/updates" },
      { label: "Step-by-step guides", href: "/guides" },
    ],
    Icon: PassportIcon,
  },
];

const SECONDARY_TASKS = [
  { label: "Browse courses by subject", href: "/study", Icon: BookIcon },
  { label: "Applying from a specific country", href: "/international", Icon: GlobeIcon },
];

const SHORTLIST_GROUPS = [
  {
    title: "Choose an intake",
    Icon: CalendarIcon,
    links: [
      { label: "February 2027", href: "/deadlines/february-2027-intake" },
      { label: "July 2027", href: "/deadlines/july-2027-intake" },
    ],
  },
  {
    title: "Plan your budget",
    Icon: CoinIcon,
    links: [
      { label: "Affordable universities", href: "/best/affordable-australian-universities-for-international-students" },
      { label: "No application fee", href: "/best/australian-universities-with-no-application-fee" },
    ],
  },
  {
    title: "Explore more options",
    Icon: GlobeIcon,
    links: [
      { label: "Regional universities", href: "/best/regional-australian-universities-for-skilled-migration" },
      { label: "Automatic scholarships", href: "/best/australian-universities-with-automatic-scholarships" },
    ],
  },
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

          {/* Search is primary; the one existing, locally hosted photograph adds context. */}
          <section aria-labelledby="home-title" className="rounded-2xl border border-line bg-mist/40 p-4 sm:p-7 lg:p-8">
            <div className="grid items-center gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
              <div className="min-w-0">
                <p className="inline-flex flex-wrap items-center gap-2 font-utility text-xs font-semibold tracking-wide text-status-open uppercase">
                  <GlobeIcon className="h-4 w-4" /> Independent guide
                </p>
                <h1 id="home-title" className="mt-3 max-w-xl font-display text-[2rem] leading-[1.08] font-semibold tracking-tight text-ink text-balance sm:text-4xl lg:text-[2.8rem]">
                  Study, work &amp; visas in Australia.
                </h1>
                <p className="mt-3 max-w-lg font-body text-base leading-relaxed text-slate">
                  Find courses, compare costs and explore visa and career requirements.
                </p>
                <SearchBar className="mt-5" variant="pill" placeholder="Courses or visas" />
                <nav aria-label="Quick pathways" className="mt-3 grid grid-cols-3 gap-2 lg:hidden">
                  {[
                    { label: "Study", href: "/universities" },
                    { label: "Work", href: "/occupations" },
                    { label: "Visas", href: "/visas" },
                  ].map((path) => (
                    <Link key={path.href} href={path.href} prefetch={false} className="flex min-h-11 items-center justify-center rounded-lg border border-line bg-paper font-body text-sm font-semibold text-ink hover:underline">
                      {path.label} →
                    </Link>
                  ))}
                </nav>
                <p className="mt-3 flex items-center gap-2 font-body text-xs font-medium text-slate">
                  <CheckBadgeIcon className="h-4 w-4 shrink-0 text-status-open" />
                  No paid rankings.
                </p>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/photos/student-library-384.webp"
                srcSet="/photos/student-library-384.webp 384w, /photos/student-library-768.webp 768w, /photos/student-library-950.webp 950w"
                sizes="(min-width:1024px) 430px, calc(100vw - 4rem)"
                width={950}
                height={535}
                loading="lazy"
                decoding="async"
                alt={PHOTO_CREDITS["student-library"].alt}
                className="mx-auto aspect-[950/535] h-auto w-full max-w-lg rounded-xl border border-line object-cover"
              />
            </div>
          </section>

          {/* The first three paths are links, not new routes or client requests. */}
          <section aria-labelledby="journeys-title" className="mt-5 sm:mt-6">
            <h2 id="journeys-title" className="font-display text-xl font-semibold text-ink sm:text-2xl">Choose your pathway</h2>
            <ul className="mt-3 grid gap-3 md:grid-cols-3">
              {JOURNEYS.map(({ title, description, href, action, links, Icon, tone, iconTone }) => (
                <li key={href} className={`flex min-w-0 flex-col rounded-2xl border p-4 sm:p-5 ${tone}`}>
                  <span aria-hidden="true" className={`mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl ${iconTone}`}>
                    <Icon className="h-7 w-7" />
                  </span>
                  <h3 className="font-display text-xl leading-snug font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 flex-1 font-body text-sm leading-relaxed text-slate">{description}</p>
                  <Link href={href} prefetch={false} className="mt-4 flex min-h-11 items-center justify-between gap-2 rounded-lg bg-ink px-3 py-2 font-body text-sm font-semibold text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                    {action}<span aria-hidden="true">→</span>
                  </Link>
                  <div className="mt-2 flex flex-wrap gap-x-4">
                    {links.map((link) => (
                      <Link key={link.href} href={link.href} prefetch={false} className="inline-flex min-h-10 items-center font-body text-xs font-medium text-ink underline underline-offset-3 hover:text-brand">
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mist px-4 py-3">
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

          {/* Practical tools: concise horizontal link rows rather than another card wall. */}
          <section aria-labelledby="planning-tools-title" className="mt-9 sm:mt-12">
            <h2 id="planning-tools-title" className={sectionTitleClass}>Useful planning tools</h2>
            <ul className="mt-4 grid rounded-2xl border border-line bg-paper px-3 sm:grid-cols-2 sm:px-4 lg:grid-cols-4">
              {[...PRIMARY_TASKS, ...SECONDARY_TASKS.map((task) => ({ ...task, desc: task.href === "/study" ? "Explore fields of study." : "Find guidance for your country." }))].map(({ label, href, desc, Icon }) => (
                <li key={href} className="min-w-0 border-b border-line/60 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0 lg:[&:nth-last-child(-n+4)]:border-b-0">
                  <Link prefetch={false} href={href} className="group flex min-h-[4.5rem] items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-mist/65 sm:px-3">
                    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#edf5ee] text-status-open"><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-body text-sm font-semibold text-ink group-hover:underline">{label}</span>
                      <span className="mt-0.5 block font-body text-xs text-slate">{desc}</span>
                    </span>
                    <span aria-hidden="true" className="text-slate group-hover:text-brand">→</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-body text-sm">
              <span className="font-semibold text-slate">Country guides:</span>
              <Link prefetch={false} href="/international/nepal" className="inline-flex min-h-10 items-center font-medium text-status-open underline underline-offset-2">Nepal</Link>
              <Link prefetch={false} href="/international/india" className="inline-flex min-h-10 items-center font-medium text-status-open underline underline-offset-2">India</Link>
              <Link prefetch={false} href="/international" className="inline-flex min-h-10 items-center font-medium text-status-open underline underline-offset-2">All countries →</Link>
            </div>
          </section>

          {/* Decision shortcuts grouped by what a visitor needs. */}
          <section aria-labelledby="next-step-title" className="mt-9 sm:mt-12">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="next-step-title" className={sectionTitleClass}>Plan your next step</h2>
              <Link prefetch={false} href="/best" className={moreLinkClass}>Browse all shortlists &rarr;</Link>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {SHORTLIST_GROUPS.map(({ title, Icon, links }) => (
                <div key={title} className="rounded-xl border border-line bg-mist/35 p-4">
                  <h3 className="flex items-center gap-2 font-body text-sm font-semibold text-ink"><Icon className="h-5 w-5 shrink-0 text-status-open" />{title}</h3>
                  <ul className="mt-2 divide-y divide-line">
                    {links.map(({ label, href }) => (
                      <li key={href}><Link prefetch={false} href={href} className="group flex min-h-11 items-center justify-between gap-2 py-2 font-body text-sm font-medium text-ink hover:underline">{label}<span aria-hidden="true" className="text-status-open">→</span></Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* NEXT DEADLINES — the flagship data, always open */}
          {upcoming.length > 0 && (
            <section className="mt-12">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className={sectionTitleClass}>Next application deadlines</h2>
                <Link prefetch={false} href="/deadlines" className={moreLinkClass}>
                  Full calendar &rarr;
                </Link>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-line">
                <table className="w-full border-collapse text-left sm:min-w-[36rem]">
                  <caption className="sr-only">Next application deadlines for international students, by university and intake</caption>
                  <thead>
                    <tr className="bg-brand/10">
                      <th scope="col" className={thClass}>University<span className="sm:hidden"> / intake</span></th>
                      <th scope="col" className={`hidden sm:table-cell ${thClass}`}>Intake</th>
                      <th scope="col" className={thClass}>Apply by<span className="sm:hidden"> / status</span></th>
                      <th scope="col" className={`hidden sm:table-cell ${thClass}`}>Status</th>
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
                      const intake = <>{d.deadline_type?.name}{d.degree_level ? ` · ${d.degree_level.name}` : ""}</>;
                      const status = (
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-utility text-xs font-semibold ${rolling ? "bg-status-open/10 text-status-open" : soon ? "border border-status-pending/30 bg-status-pending/10 text-status-pending" : "bg-mist text-slate"}`}>
                          {rolling ? "Accepting now" : soon ? `Closing in ${days}d` : "Upcoming"}
                        </span>
                      );
                      return (
                        <tr key={d.id} className="border-t border-line">
                          <td className="px-3 py-3 align-top sm:px-4 sm:align-middle">
                            <Link prefetch={false}
                              href={`/universities/${d.university?.slug}`}
                              className="font-body text-sm font-semibold text-ink hover:underline"
                            >
                              {d.university?.name}
                            </Link>
                            <span className="mt-1 block text-xs text-slate sm:hidden">{intake}</span>
                          </td>
                          <td className="hidden px-4 py-3 font-body text-sm text-ink/75 sm:table-cell">{intake}</td>
                          <td className="px-3 py-3 align-top font-utility text-sm text-ink/75 sm:px-4 sm:align-middle">
                            <span className="whitespace-nowrap">{rolling ? "Rolling" : formatDeadlineDate(d.deadline_date, d.date_kind)}</span>
                            <span className="mt-1 block sm:hidden">{status}</span>
                          </td>
                          <td className="hidden px-4 py-3 sm:table-cell">{status}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 font-utility text-xs text-slate">
                Published closing dates. Each row links to the university&rsquo;s page
                for further details and sources.
              </p>

              <div className="mt-4 rounded-2xl border border-line bg-mist p-5 sm:p-6">
                <p className="mb-3 font-body text-sm font-medium text-ink">
                  Register interest in planned deadline and visa updates.
                  Automatic alerts are not yet available. See our{" "}
                  <Link href="/privacy" prefetch={false} className="underline underline-offset-2">privacy policy</Link>{" "}
                  or <Link href="/contact" prefetch={false} className="underline underline-offset-2">contact us</Link> to withdraw your interest.
                </p>
                <EmailSignupForm source="homepage-deadlines" />
              </div>
            </section>
          )}

          {/* EXPLORE UNIVERSITIES */}
          {featured.length > 0 && (
            <section className="mt-12">
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className={sectionTitleClass}>Explore universities</h2>
                <Link prefetch={false} href="/compare/universities" className={moreLinkClass}>
                  Compare all
                </Link>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {featured.map((u) => (
                  <li key={u.slug}>
                    <Link prefetch={false}
                      href={`/universities/${u.slug}`}
                      className="group flex h-full items-center gap-3 rounded-xl border border-line px-4 py-3 hover:bg-mist/35"
                    >
                      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#edf5ee] text-status-open"><BuildingIcon className="h-5 w-5" /></span>
                      <span className="min-w-0 flex-1">
                      <span className="block font-body text-[0.98rem] font-semibold text-ink group-hover:underline">{u.name}</span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-utility text-xs text-slate">
                        {u.city && <span>{u.city}</span>}
                        {u.tuition_international != null && (
                          <span className="text-status-open">
                            Listed tuition:{" "}
                            {formatCurrency(
                              u.tuition_international,
                              u.currency ?? "AUD",
                            )}
                          </span>
                        )}
                      </span>
                      </span>
                      <span aria-hidden="true" className="text-status-open">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Editorial discovery: guides for planning, chronological news for keeping current. */}
          {(recentGuides.length > 0 || recentPosts.length > 0) && (
            <section className="mt-12 grid gap-9 md:grid-cols-2 lg:gap-12">
              {recentGuides.length > 0 && (
                <div className="min-w-0">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h2 className={sectionTitleClass}>From the guides</h2>
                    <Link prefetch={false} href="/guides" className={moreLinkClass}>All guides →</Link>
                  </div>
                  <ul>
                    {recentGuides.map((g, index) => (
                      <li key={g.slug} className={index === 0 ? "border-l-4 border-status-open bg-[#edf5ee]" : "border-b border-line"}>
                        <Link prefetch={false} href={`/guides/${g.slug}`} className={index === 0 ? "group block p-4 sm:p-5 hover:underline focus-visible:outline-2" : "group flex min-h-12 items-center gap-3 py-3 focus-visible:outline-2"}>
                          <span className="min-w-0 flex-1">
                            {g.country && <span className="mb-1 block font-utility text-xs font-medium text-status-open">{g.country.name}</span>}
                            <span className={`block font-display font-semibold text-ink group-hover:underline ${index === 0 ? "text-xl sm:text-2xl leading-snug" : "text-base leading-snug"}`}>{g.title}</span>
                            {index === 0 && g.excerpt && <span className="mt-2 block font-body text-sm leading-relaxed text-slate">{g.excerpt}</span>}
                          </span>
                          {index === 0 ? <span className="mt-3 inline-flex items-center gap-1 font-body text-sm font-semibold text-status-open">Read guide <span aria-hidden="true">→</span></span> : <span aria-hidden="true" className="shrink-0 text-status-open">→</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {recentPosts.length > 0 && (
                <div className="min-w-0">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h2 className={sectionTitleClass}>Latest updates</h2>
                    <Link prefetch={false} href="/blog" className={moreLinkClass}>All posts →</Link>
                  </div>
                  <ul className="border-t-2 border-ink">
                    {recentPosts.map((p, index) => (
                      <li key={p.slug} className="border-b border-line">
                        <Link prefetch={false} href={`/blog/${p.slug}`} className="group grid min-h-14 gap-1.5 py-3 focus-visible:outline-2 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-3">
                          {p.published_at ? (
                            <time dateTime={p.published_at} className="font-utility text-xs leading-relaxed font-medium text-slate">
                              {new Date(p.published_at).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })}
                            </time>
                          ) : <span aria-hidden="true" />}
                          <span className="flex min-w-0 items-start gap-3">
                            <span className="min-w-0 flex-1">
                              <span className="block font-display text-base leading-snug font-semibold text-ink group-hover:underline">{p.title}</span>
                              {index === 0 && p.excerpt && <span className="mt-1.5 block font-body text-sm leading-relaxed text-slate">{p.excerpt}</span>}
                            </span>
                            <span aria-hidden="true" className="shrink-0 text-status-open">→</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Site scale + country coverage */}
          <p className="mt-12 font-utility text-xs text-slate">
            {stats.universityCount.toLocaleString()} {stats.universityCount === 1 ? "university" : "universities"} &middot;{" "}
            {roundedCourses > 0 ? `${roundedCourses.toLocaleString()}+` : stats.programCount.toLocaleString()} courses &middot;{" "}
            {stats.deadlineCount.toLocaleString()} sourced deadlines.{" "}
            {countries.length > 1 ? (
              <>
                Browse by country:{" "}
                {countries.map((c, i) => (
                  <span key={c.code}>
                    <Link prefetch={false}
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

          <WhyTrust className="mt-8" />
      </div>

    </main>
  );
}
