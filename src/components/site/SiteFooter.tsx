import Link from "next/link";
import { joinWithAnd } from "@/lib/format";
import { listPublicCountries } from "@/lib/queries/public-countries";

const EXPLORE = [
  { label: "Universities", href: "/universities" },
  { label: "Study by country", href: "/international" },
  { label: "Application deadlines", href: "/deadlines" },
  { label: "Courses by subject", href: "/study" },
  { label: "Cost of living", href: "/cost-of-living" },
  { label: "Cost calculator", href: "/cost-calculator" },
  { label: "WAM calculator", href: "/wam-calculator" },
  { label: "IELTS to PTE converter", href: "/ielts-pte-calculator" },
  { label: "Scholarships", href: "/scholarships" },
  { label: "Best universities (shortlists)", href: "/best" },
  { label: "Compare universities", href: "/compare" },
  { label: "Find a university (quiz)", href: "/quiz" },
];

const LEARN = [
  { label: "How-to guides", href: "/guides" },
  { label: "Skilled occupations", href: "/occupations" },
  { label: "Visa subclasses", href: "/visas" },
  { label: "Student & visa updates", href: "/updates" },
  { label: "Points calculator (189, 190, 491)", href: "/visas/points-calculator" },
  { label: "Victorian Points Test calculator", href: "/visas/victorian-points-calculator" },
  { label: "SkillSelect invitation rounds", href: "/visas/invitation-rounds" },
  { label: "Blog", href: "/blog" },
];

const SITE = [
  { label: "About", href: "/about" },
  { label: "Methodology & data sources", href: "/methodology" },
  { label: "Editorial policy", href: "/editorial-policy" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Cookie preferences", href: "/privacy#cookie-preferences" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Disclaimer", href: "/disclaimer" },
];

const linkCls =
  "font-body text-sm text-white/75 transition-colors duration-150 hover:text-white";
const headingCls =
  "font-body text-xs font-semibold tracking-wider text-sun uppercase";

export async function SiteFooter() {
  const countries = await listPublicCountries();

  return (
    <footer className="site-footer mt-16 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-lg font-semibold text-white">
            Where To Apply
          </p>
          <p className="mt-2 max-w-xs font-body text-sm text-white/75">
            Independent information on study, skilled career pathways and visas in{" "}
            {joinWithAnd(countries.map((c) => c.name))}.
          </p>
          <p className="mt-3 font-body text-sm text-white/75">
            Browse by country:{" "}
            {countries.map((c, i) => (
              <span key={c.code}>
                <Link href={countries.length > 1 ? `/deadlines?country=${c.code}` : "/deadlines"} className="underline underline-offset-2 text-white hover:text-sun">
                  {c.name}
                </Link>
                {i < countries.length - 1 && ", "}
              </span>
            ))}
          </p>
        </div>

        <div>
          <p className={headingCls}>Explore</p>
          <ul className="mt-3 flex flex-col gap-2">
            {EXPLORE.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkCls}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className={headingCls}>Work, visas & guides</p>
          <ul className="mt-3 flex flex-col gap-2">
            {LEARN.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkCls}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className={headingCls}>Site</p>
          <ul className="mt-3 flex flex-col gap-2">
            {SITE.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkCls}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        className="border-t border-white/15 px-6 py-4"
        style={{ paddingBottom: "calc(1rem + var(--cookie-banner-h))" }}
      >
        <p className="mx-auto max-w-6xl font-utility text-xs text-white/60">
          © {new Date().getFullYear()} Where To Apply. Not affiliated with any
          university. Information is independently researched and verified; see
          each page&rsquo;s &ldquo;last verified&rdquo; date and sources.
        </p>
      </div>
    </footer>
  );
}
