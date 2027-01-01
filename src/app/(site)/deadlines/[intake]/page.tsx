import { AIB_SLUG, AIB_PROFILE, AIB_ABOUT } from "@/lib/aib-online";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FaqSection } from "@/components/site/FaqSection";
import { IntakeDeadlineFinder } from "@/components/site/IntakeDeadlineFinder";
import { LastVerified } from "@/components/site/LastVerified";
import { ProfileSection } from "@/components/site/ProfileSection";
import { RelatedLinks } from "@/components/site/RelatedLinks";
import { StatusBadge } from "@/components/StatusBadge";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { faqJsonLd } from "@/lib/faq";
import { deadlineBadgeStatus, formatDeadlineDate } from "@/lib/deadline-status";
import { universityDeadlineHref } from "@/lib/deadline-detail";
import { getIntakeHub, INTAKE_HUB_SLUGS } from "@/lib/intakes";
import { JULY_2027_COURSE_EXAMPLES } from "@/features/universities/targeted-application-guidance";
import { FOUNDER_JSON_LD, ORGANIZATION_ID } from "@/lib/author-jsonld";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";
import {
  listIntakeDeadlines,
  type IntakeDeadlineRow,
} from "@/lib/queries/public-deadlines";
import { JsonLd } from "@/lib/json-ld";
import { composeTitle, pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

export function generateStaticParams() {
  return INTAKE_HUB_SLUGS.map((intake) => ({ intake }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ intake: string }>;
}): Promise<Metadata> {
  const { intake } = await params;
  const hub = getIntakeHub(intake);
  if (!hub) return {};
  return pageMetadata({
    title: composeTitle(hub.metaTitle),
    description: hub.metaDescription,
    path: `/deadlines/${hub.slug}`,
    type: "article",
  });
}

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

type UniversityGroup = {
  slug: string;
  name: string;
  rows: IntakeDeadlineRow[];
};

function groupByUniversity(rows: IntakeDeadlineRow[]): UniversityGroup[] {
  const groups = new Map<string, UniversityGroup>();
  for (const row of rows) {
    if (!row.university) continue;
    const key = row.university.slug;
    if (!groups.has(key)) {
      groups.set(key, {
        slug: row.university.slug,
        name: row.university.name,
        rows: [],
      });
    }
    groups.get(key)!.rows.push(row);
  }
  const ordered = [...groups.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const g of ordered) {
    g.rows.sort(
      (a, b) =>
        (a.degree_level?.name ?? "").localeCompare(b.degree_level?.name ?? "") ||
        a.deadline_date.localeCompare(b.deadline_date),
    );
  }
  return ordered;
}

export default async function IntakeDeadlinePage({
  params,
}: {
  params: Promise<{ intake: string }>;
}) {
  const { intake } = await params;
  const hub = getIntakeHub(intake);
  if (!hub) notFound();

  const rows = (await listIntakeDeadlines(hub.deadlineTypes)).filter((row) => row.university?.slug !== AIB_SLUG);
  const groups = groupByUniversity(rows);

  const pageUrl = `${SITE_URL}/deadlines/${hub.slug}`;
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Deadlines", href: "/deadlines" },
    { label: `${hub.intakeName} intake` },
  ];

  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: hub.metaTitle,
      description: hub.metaDescription,
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      datePublished: `${hub.publishedAt}T00:00:00Z`,
      dateModified: `${hub.lastVerified}T00:00:00Z`,
      author: FOUNDER_JSON_LD,
      publisher: { "@id": ORGANIZATION_ID },
    },
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: `Australian university application deadlines: ${hub.intakeName} intake`,
      description: `Sourced ${hub.intakeName} intake application dates for universities in Australia, by degree level.`,
      url: pageUrl,
      dateModified: `${hub.lastVerified}T00:00:00Z`,
      variableMeasured: "Application deadline date",
      isAccessibleForFree: true,
      creator: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      license: `${SITE_URL}/terms`,
    },
    breadcrumbJsonLd(breadcrumbs),
    faqJsonLd(hub.faq),
  ];

  const related = [
    { href: "/deadlines", label: "Full application deadline calendar" },
    { href: "/international/nepal", label: "Applying to Australia from Nepal" },
    { href: "/international/india", label: "Applying to Australia from India" },
    { href: "/visas/student-500", label: "Student visa (subclass 500) explained" },
    { href: "/guides/genuine-student-requirement-how-to-write-your-statement", label: "Writing your Genuine Student statement" },
    { href: "/cost-calculator", label: "Calculate the total cost of your degree" },
  ];

  return (
    <main className="mx-auto w-full max-w-4xl px-6 pt-8 pb-16">
      {jsonLd.map((block, i) => (
        <JsonLd key={i} data={block} />
      ))}

      <Breadcrumbs items={breadcrumbs} />

      <div className="page-hero">
        <p className="page-eyebrow">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-open" />
          Australian university deadlines
        </p>
        <h1 className="page-title">
          {hub.intakeName} intake deadlines for Australian universities
        </h1>
        <p className="mt-3 max-w-2xl font-body text-base text-ink/80">
          {rows.length} sourced application dates across {groups.length}{" "}
          Australian universities, undergraduate and postgraduate. Courses in
          this intake typically start in {hub.startWindow}.
        </p>
        {groups.length > 0 && (
          <a href="#intake-deadlines" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-ink px-4 py-2 font-body text-sm font-semibold text-paper">
            Find university deadlines ↓
          </a>
        )}
        <p className="mt-4 font-body text-sm text-slate">This calendar is for campus-based international applications. <Link href={AIB_PROFILE} className="underline underline-offset-2">Australian Institute of Business</Link> teaches postgraduate courses online and <a href={AIB_ABOUT} className="underline underline-offset-2">cannot enrol Student visa holders</a>; its online starts are not shown here.</p>
        <p className="mt-4 font-utility text-xs text-slate">
          Published and recommended dates are distinguished below; each row shows its verification date and source when available. Guidance around the table last
          reviewed{" "}
          <time dateTime={hub.lastVerified}>{shortDate(hub.lastVerified)}</time>.
        </p>
      </div>

      <section className="mt-6 rounded-xl border border-status-pending/25 bg-status-pending/5 p-4 sm:p-5">
        <h2 className="font-utility text-xs font-semibold tracking-wide text-slate uppercase">
          What changed
        </h2>
        <ul className="mt-3 flex flex-col gap-3">
          {hub.whatChanged.map((entry) => (
            <li key={entry.date} className="font-body text-sm text-ink">
              <span className="font-semibold">{entry.date}.</span> {entry.note}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 flow-copy flow-lead">
        {hub.intro.map((p) => (
          <p key={p.slice(0, 24)}>{p}</p>
        ))}
      </div>

      <ProfileSection narrow title={`Is the ${hub.intakeName} intake right for you?`}>
        <div className="flow-copy">
          {hub.decision.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
        {hub.altIntake.slug && (
          <p className="mt-3 font-body text-sm text-slate">
            Considering the other intake instead? See the{" "}
            <Link
              href={`/deadlines/${hub.altIntake.slug}`}
              className="font-medium text-status-open underline underline-offset-2"
            >
              {hub.altIntake.name} intake deadlines
            </Link>
            .
          </p>
        )}
      </ProfileSection>

      <ProfileSection narrow title="When to start: the timeline">
        <ol className="flex flex-col gap-4">
          {hub.timeline.map((t) => (
            <li key={t.step} className="border-l-2 border-status-open/30 pl-4">
              <p className="font-utility text-xs font-semibold tracking-wide text-status-open uppercase">
                {t.when}
              </p>
              <p className="mt-0.5 font-body text-base font-semibold text-ink">
                {t.step}
              </p>
              <p className="mt-1 font-body text-sm leading-relaxed text-slate">
                {t.detail}
              </p>
            </li>
          ))}
        </ol>
      </ProfileSection>

      {hub.slug === "july-2027-intake" && (
        <ProfileSection narrow title="Two courses with verified mid-year entry">
          <p className="mb-3 text-sm text-slate">A university&rsquo;s mid-year intake does not mean every course or specialisation is available. These two course examples were checked on 24 December 2026.</p>
          <ul className="grid gap-3">
            {JULY_2027_COURSE_EXAMPLES.map((example) => (
              <li key={example.href} className="rounded-lg border border-line bg-mist/30 p-4 text-sm">
                <Link href={example.href} prefetch={false} className="font-semibold text-status-open underline underline-offset-2">{example.label}</Link>
                <p className="mt-1 leading-relaxed text-slate">{example.note}</p>
                <a href={example.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-slate underline underline-offset-2">Official course source ↗</a>
              </li>
            ))}
          </ul>
        </ProfileSection>
      )}

      <ProfileSection id="intake-deadlines" title="Application deadlines by university">
        <p className="mb-4 font-body text-sm text-slate">
          Each row is either a firm international closing date or, where a
          university assesses applications on a rolling basis, the recommended
          date to apply by. Universities that run terms or trimesters rather
          than semesters (for example Bond and UNSW) are not listed here; see
          the{" "}
          <Link
            href="/deadlines"
            className="font-medium text-status-open underline underline-offset-2"
          >
            full calendar
          </Link>{" "}
          for those.
        </p>

        <IntakeDeadlineFinder
          intakeName={hub.intakeName}
          groups={groups.map((group) => ({
            slug: group.slug,
            name: group.name,
            rowCount: group.rows.length,
            rows: group.rows.map((row, rowIndex) => {
                const status = deadlineBadgeStatus(
                  row.deadline_date,
                  row.is_rolling,
                );
                return (
                  <tr
                    key={row.id}
                    className="border-b border-line/60 last:border-b-0 align-top"
                  >
                    <td className="px-3 py-2.5">
                      {rowIndex === 0 ? (
                        <Link
                          href={universityDeadlineHref(group.slug)}
                          className="font-medium text-status-open underline underline-offset-2"
                        >
                          {group.name}
                        </Link>
                      ) : (
                        <span className="sr-only">{group.name}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate">
                      {row.degree_level?.name ?? "All"}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <span
                          className={
                            row.date_kind === "closing_date"
                              ? "font-utility text-ink"
                              : "font-utility text-slate"
                          }
                        >
                          {formatDeadlineDate(
                            row.deadline_date,
                            row.date_kind,
                          )}
                        </span>
                        {row.date_kind === "closing_date" ? (
                          <StatusBadge status={status} />
                        ) : (
                          <span className="font-body text-xs text-slate">
                            Recommended
                          </span>
                        )}
                      </span>
                      {row.notes ? (
                        <span className="mt-1 block font-body text-xs leading-snug text-slate">
                          {row.notes}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 font-utility text-xs text-slate">
                      {row.last_verified_at
                        ? shortDate(row.last_verified_at)
                        : "not recorded"}
                      {row.source_url ? (
                        <>
                          {" "}
                          <a
                            href={row.source_url}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="underline decoration-slate/40 underline-offset-2 hover:text-ink"
                          >
                            source
                          </a>
                        </>
                      ) : null}
                    </td>
                  </tr>
                );
              }),
          }))}
        />

        {groups.length === 0 && (
          <p className="mt-4 font-body text-sm text-slate">
            Deadline rows for this intake are being verified. Check the{" "}
            <Link
              href="/deadlines"
              className="font-medium text-status-open underline underline-offset-2"
            >
              full calendar
            </Link>{" "}
            in the meantime.
          </p>
        )}
      </ProfileSection>

      <FaqSection
        heading={`${hub.intakeName} intake: common questions`}
        items={hub.faq}
      />

      <div className="mt-10">
        <LastVerified date={hub.lastVerified} sources={hub.sources} />
      </div>

      <RelatedLinks
        items={related}
        className="mt-10 border-t border-ink/10 pt-8"
      />

      <p className="mt-8 font-body text-xs text-slate">
        This is general information, not migration advice. Application dates,
        visa rules, and university requirements change. Confirm every figure with
        the university and the Australian Government before you rely on it.
      </p>
    </main>
  );
}
