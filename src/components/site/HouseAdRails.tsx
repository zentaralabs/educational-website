"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { EmailSignupForm } from "@/components/site/EmailSignupForm";
import { trackEvent } from "@/lib/analytics";

/** Content sections that get side rails. Tools, the quiz, legal pages and
 *  the homepage deliberately don't. */
const SECTIONS = [
  "guides",
  "blog",
  "universities",
  "international",
  "study",
  "scholarships",
  "visas",
  "compare",
  "best",
  "occupations",
  "cost-of-living",
];
const EXCLUDED = new Set([
  "/universities/in",
  "/visas/points-calculator",
  "/compare/universities",
]);

function showRails(pathname: string): boolean {
  if (pathname === "/updates") return true;
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length < 2 || !SECTIONS.includes(parts[0])) return false;
  return !EXCLUDED.has(`/${parts[0]}/${parts[1]}`) || parts.length > 2;
}

function ToolCard({
  slot,
  href,
  color,
  label,
  title,
  short,
  body,
  cta,
}: {
  slot: string;
  href: string;
  color: string;
  label: string;
  title: string;
  /** Shorter title for the compact (1280-1400px) rail. */
  short: string;
  body: string;
  cta: string;
}) {
  return (
    <div
      className="rail-card rounded-2xl border border-line bg-paper shadow-card"
      style={{ borderTop: `4px solid ${color}` }}
    >
      <p
        className="rail-detail font-utility text-[0.7rem] font-semibold tracking-wider uppercase"
        style={{ color }}
      >
        {label}
      </p>
      <p className="rail-title mt-1.5 font-display leading-snug font-semibold text-ink">
        <span className="rail-full">{title}</span>
        <span className="rail-short">{short}</span>
      </p>
      <p className="rail-detail mt-1.5 font-body text-[0.8rem] leading-snug text-slate">{body}</p>
      <Link
        href={href}
        prefetch={false}
        onClick={() => trackEvent("house_ad_click", { slot })}
        className="rail-cta mt-3 inline-block rounded-full font-body font-semibold text-white"
        style={{ background: "var(--color-ink)" }}
      >
        {cta} &rarr;
      </Link>
    </div>
  );
}

/**
 * One relevant resource rail, shown only when there is genuinely enough
 * desktop space. No ad code or blank ad boxes until monetization is enabled.
 * Future ad placement is separate from these interactive tools; see ADSENSE_LAYOUT.md.
 */
export function HouseAdRails() {
  const pathname = usePathname();
  if (!showRails(pathname)) return null;

  const visaOrWork = pathname.startsWith("/visas/") || pathname.startsWith("/occupations/") || pathname === "/updates";

  return (
    <aside aria-label="Useful tools and alerts" className="house-rail house-rail-right">
      <div className="pointer-events-auto flex flex-col gap-4 pt-8">
        {visaOrWork ? (
          <>
            <ToolCard
              slot="left-points"
              href="/visas/points-calculator"
              color="var(--color-violet)"
              label="Free tool"
              title="Estimate skilled visa points"
              short="Skilled visa points"
              body="Check your indicative points for the 189, 190 and 491 visas."
              cta="Calculate"
            />
            <ToolCard
              slot="right-updates"
              href="/updates"
              color="var(--color-brand)"
              label="Visa information"
              title="Policy updates"
              short="Policy updates"
              body="Read changes to visa rules and their effective dates."
              cta="Read updates"
            />
          </>
        ) : (
          <>
            <ToolCard
              slot="right-cost"
              href="/cost-calculator"
              color="var(--color-brand)"
              label="Free tool"
              title="Estimate your study costs"
              short="Study costs"
              body="Include tuition, rent, health cover and flights in your budget."
              cta="Calculate"
            />
            <ToolCard
              slot="left-quiz"
              href="/quiz"
              color="var(--color-violet)"
              label="Free tool"
              title="Find matching courses"
              short="Course match"
              body="Explore options based on your budget and preferences."
              cta="Find a course"
            />
          </>
        )}
        <div className="rail-card rounded-2xl border border-line bg-paper p-4">
          <p className="font-body text-sm font-semibold text-ink">Register interest in updates</p>
          <p className="mt-2 mb-3 font-body text-xs leading-relaxed text-slate">
            Planned deadline and visa updates. Automatic alerts are not yet available.
          </p>
          <div className="rail-signup">
            <EmailSignupForm source="side-rail" />
          </div>
        </div>
      </div>
    </aside>
  );
}
