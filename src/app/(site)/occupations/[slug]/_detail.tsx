import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { PageJumpLinks } from "@/components/site/PageJumpLinks";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { LastVerified } from "@/components/site/LastVerified";
import { RelatedLinks } from "@/components/site/RelatedLinks";
import { SectionHeading } from "@/components/site/SectionHeading";
import { Fact, FactGrid } from "@/components/site/FactGrid";
import { ArrowUpRightIcon, PassportIcon } from "@/components/site/icons";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import {
  getProgramsForOccupation,
  getPublishedOccupation,
  listPublishedOccupations,
} from "@/lib/queries/public-occupations";
import { SITE_YEAR } from "@/lib/site-config";
import {
  clusterLead,
  clusterRelatives,
  isClusterDuplicate,
} from "@/lib/occupation-clusters";
import { JsonLd } from "@/lib/json-ld";
import { composeTitle, pageMetadata } from "@/lib/page-metadata";

// Popular occupations (e.g. Registered Nurse, Software Engineer) can have
// hundreds of matching programs across dozens of universities, while niche
// ones have a handful — an unpaginated page swung from ~650 to ~6,100 words
// purely on table row count. Capping universities per page keeps every
// occupation page in a consistent, genuinely readable range and gives the
// long tail of universities real, crawlable `?page=N` URLs instead of an
// ever-growing single page.
const UNIVERSITIES_PER_PAGE = 15;

// Metadata and page rendering both use this request-scoped result.
const loadOccupation = cache(async (slug: string) => {
  const occupation = await getPublishedOccupation(slug);
  if (!occupation) return null;
  const programs = await getProgramsForOccupation(slug);
  return { occupation, programs };
});

function groupByUniversity(programs: Awaited<ReturnType<typeof getProgramsForOccupation>>) {
  return Array.from(
    programs.reduce((map, p) => {
      const existing = map.get(p.university.slug);
      if (existing) existing.push(p);
      else map.set(p.university.slug, [p]);
      return map;
    }, new Map<string, typeof programs>()),
  )
    .map(([universitySlug, rows]) => ({
      universitySlug,
      university: rows[0].university,
      programs: rows.sort((a, b) => a.program.name.localeCompare(b.program.name)),
    }))
    .sort((a, b) => a.university.name.localeCompare(b.university.name));
}

export async function occupationMetadata(slug: string, pageNum = 1) {
  const data = await loadOccupation(slug);
  if (!data) return {};
  const { occupation, programs } = data;
  const totalPages = Math.max(1, Math.ceil(groupByUniversity(programs).length / UNIVERSITIES_PER_PAGE));
  if (!Number.isSafeInteger(pageNum) || pageNum < 1 || pageNum > totalPages) return {};

  const title = composeTitle(occupation.name, [
    `ANZSCO ${occupation.anzsco_code}: Visa & Degree Pathways ${SITE_YEAR}`,
    `Visa & Degree Pathways ${SITE_YEAR}`,
    `${SITE_YEAR}`,
  ]);
  const description =
    pageNum === 1
      ? `${occupation.name} (ANZSCO ${occupation.anzsco_code}): skilled occupation list status, visa pathway, and ${programs.length} potentially related Australian study program${programs.length === 1 ? "" : "s"} to explore.`
      : `${occupation.name} (ANZSCO ${occupation.anzsco_code}): more potentially related Australian study programs. Page ${pageNum} of ${totalPages}.`;

  return pageMetadata({
    title,
    description,
    path: pageNum === 1 ? `/occupations/${slug}` : `/occupations/${slug}?page=${pageNum}`,
    type: "article",
    image: `/occupations/${slug}/og`,
    // Thin without the reverse lookup — index only occupations that actually
    // resolve to at least one real published program. See the "SEO/keyword
    // assessment" note in memory: the reverse lookup is the whole point, not
    // the ANZSCO trivia every migration-agent SOL page already has.
    robots: { index: programs.length > 0 && !isClusterDuplicate(slug), follow: true },
  });
}

function listBadges(occupation: { mltssl: boolean; stsol: boolean; rol: boolean; csol: boolean }) {
  return [
    occupation.mltssl && "MLTSSL",
    occupation.stsol && "STSOL",
    occupation.rol && "ROL",
    occupation.csol && "CSOL",
  ].filter(Boolean) as string[];
}

export async function renderOccupationDetail(slug: string, pageNum = 1) {
  const data = await loadOccupation(slug);
  if (!data) notFound();
  const { occupation, programs } = data;

  // Occupations that link the same set of degrees. Only the lead of each
  // cluster is indexed (see lib/occupation-clusters); every member points at
  // the others so the shared list has one obvious home.
  const relativeSlugs = clusterRelatives(slug);
  const leadSlug = clusterLead(slug);
  const nameBySlug = relativeSlugs.length
    ? new Map((await listPublishedOccupations()).map((o) => [o.slug, o.name]))
    : new Map<string, string>();
  const relatives = relativeSlugs.flatMap((s) => {
    const name = nameBySlug.get(s);
    return name ? [{ href: `/occupations/${s}`, label: name }] : [];
  });

  const lists = listBadges(occupation);
  const pointsTested = occupation.mltssl || occupation.stsol || occupation.rol;

  const allUniversities = groupByUniversity(programs);
  const totalPages = Math.max(1, Math.ceil(allUniversities.length / UNIVERSITIES_PER_PAGE));
  if (!Number.isSafeInteger(pageNum) || pageNum < 1 || pageNum > totalPages) notFound();
  const universities = allUniversities.slice(
    (pageNum - 1) * UNIVERSITIES_PER_PAGE,
    pageNum * UNIVERSITIES_PER_PAGE,
  );

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Occupations", href: "/occupations" },
    { label: occupation.name },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Occupation",
    name: occupation.name,
    occupationalCategory: occupation.anzsco_code,
    description: occupation.summary ?? occupation.visa_pathway_note ?? undefined,
    dateModified: occupation.last_verified_at ?? undefined,
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />

      <Breadcrumbs items={breadcrumbs} />

      <div className="page-hero">
        <p className="page-eyebrow">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-open" />
          ANZSCO {occupation.anzsco_code}
          {occupation.skill_level != null && ` · Skill level ${occupation.skill_level}`}
        </p>
        <h1 className="page-title">
          {occupation.name}
        </h1>
        {occupation.summary && (
          <p className="mt-4 max-w-2xl font-body text-base leading-relaxed text-ink/90 sm:text-lg">
            {occupation.summary}
          </p>
        )}
        {lists.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {lists.map((list) => (
              <span
                key={list}
                className="rounded-full bg-status-open/10 px-2.5 py-1 font-utility text-xs font-semibold text-status-open"
              >
                {list}
              </span>
            ))}
          </div>
        )}
      </div>

      <PageJumpLinks items={[
        { id: "occupation-facts", label: "Key facts" },
        Boolean(occupation.visa_pathway_note) && { id: "visa-pathway", label: "Visa pathways" },
        universities.length > 0 && { id: "degree-pathways", label: "Explore degrees" },
        Boolean(occupation.last_verified_at || occupation.source_url) && { id: "sources", label: "Sources" },
      ]} />
      <section id="occupation-facts" className="mt-6 scroll-mt-6" aria-labelledby="occupation-facts-title">
        <h2 id="occupation-facts-title" className="font-display text-2xl font-semibold text-ink">At a glance</h2>
      <FactGrid>
        <Fact
          label="Points-tested lists"
          value={pointsTested ? "Listed; check 189/190/491 criteria" : "Not listed here"}
        />
        <Fact
          label="Employer-sponsored (CSOL)"
          value={occupation.csol ? "Listed; check 482/186 criteria" : "Not listed here"}
        />
        <Fact label="Assessing authority" value={occupation.assessing_authority} />
        <Fact label="Skill level" value={occupation.skill_level != null ? String(occupation.skill_level) : null} />
      </FactGrid>
      <p className="mt-3 rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-slate">
        An occupation listing is not a visa invitation, job offer or skills assessment. Check your own eligibility and current official rules.
      </p>
      </section>

      {occupation.visa_pathway_note && (
        <section id="visa-pathway" className="mt-8 max-w-2xl scroll-mt-6">
          <SectionHeading>Visa pathway</SectionHeading>
          <p className="font-body text-base leading-relaxed text-ink">
            {occupation.visa_pathway_note}
          </p>
        </section>
      )}

      {relatives.length > 0 && (
        <RelatedLinks
          className="mt-10 max-w-2xl"
          heading={
            leadSlug
              ? "Related occupations: explore separately"
              : "Related occupations"
          }
          items={relatives}
        />
      )}

      {universities.length > 0 && (
        <section id="degree-pathways" className="mt-10 scroll-mt-6 border-t border-ink/10 pt-8">
          <SectionHeading>
            {programs.length} degree{programs.length === 1 ? "" : "s"} at {allUniversities.length} universit
            {allUniversities.length === 1 ? "y" : "ies"} to explore
          </SectionHeading>
          <p className="mb-4 flex items-center gap-2 font-body text-sm text-slate">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-status-open/10 text-status-open">
              <PassportIcon className="h-3.5 w-3.5" />
            </span>
            Programs matched by course title to this occupation for exploration. Check the curriculum, professional registration or accreditation, skills assessment and work experience requirements. Inclusion does not establish eligibility.
            {totalPages > 1 && ` — page ${pageNum} of ${totalPages}, alphabetically`}
          </p>
          <div className="flex flex-col gap-3">
            {universities.map(({ universitySlug, university, programs: rows }) => (
              <div
                key={universitySlug}
                className="rounded-xl border border-line bg-mist p-4"
              >
                <Link
                  href={`/universities/${universitySlug}`}
                  className="font-body text-sm font-semibold text-ink hover:underline"
                >
                  {university.name}
                  {university.city && <span className="font-normal text-slate">, {university.city}</span>}
                </Link>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                  {rows.map((r) => (
                    <li key={r.program.slug}>
                      {r.program.has_own_page ? (
                        <Link
                          href={`/universities/${universitySlug}/programs/${r.program.slug}`}
                          className="font-body text-sm text-slate underline decoration-slate/30 underline-offset-2 hover:text-ink hover:decoration-ink"
                        >
                          {r.program.name}
                        </Link>
                      ) : (
                        <span className="font-body text-sm text-slate">{r.program.name}</span>
                      )}
                      {r.program.degree_level?.name && (
                        <span className="ml-1.5 font-utility text-[10px] text-slate/70">
                          {r.program.degree_level.name}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="mt-5 flex items-center justify-between gap-3 font-body text-sm">
              {pageNum > 1 ? (
                <Link
                  href={pageNum - 1 === 1 ? `/occupations/${slug}` : `/occupations/${slug}?page=${pageNum - 1}`}
                  className="text-status-open underline underline-offset-2"
                >
                  ← Previous universities
                </Link>
              ) : (
                <span />
              )}
              <span className="text-slate">
                Page {pageNum} of {totalPages}
              </span>
              {pageNum < totalPages ? (
                <Link
                  href={`/occupations/${slug}?page=${pageNum + 1}`}
                  className="text-status-open underline underline-offset-2"
                >
                  More universities →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </section>
      )}

      <p className="mt-6 font-body text-xs text-slate">
        List membership changes over time and a positive skills assessment is
        not a guarantee of an invitation. See the{" "}
        <Link href="/guides/skilled-occupation-lists-explained" className="underline underline-offset-2 hover:text-ink">
          skilled occupation lists guide
        </Link>{" "}
        and the{" "}
        <Link href="/visas/points-calculator" className="underline underline-offset-2 hover:text-ink">
          points calculator
        </Link>{" "}
        before treating this as immigration advice.
      </p>

      <RelatedLinks
        className="mt-10 border-t border-ink/10 pt-6"
        heading="Related"
        items={[
          { href: "/guides/skilled-occupation-lists-explained", label: "MLTSSL, STSOL, CSOL and ROL explained" },
          { href: "/visas/points-calculator", label: "Estimate your skilled migration points" },
          { href: "/occupations", label: "All occupations we track" },
        ]}
      />

      <div id="sources" className="mt-8 scroll-mt-6">
        <LastVerified date={occupation.last_verified_at} sources={occupation.source_url ? [occupation.source_url] : null} />
      </div>

      <div className="mt-6 border-t border-ink/10 pt-6">
        <Link
          href="/occupations"
          className="group inline-flex items-center gap-2 font-body text-sm font-medium text-ink"
        >
          <ArrowUpRightIcon className="h-3.5 w-3.5 rotate-[225deg] text-slate transition-colors group-hover:text-status-open" />
          All occupations
        </Link>
      </div>
    </main>
  );
}
