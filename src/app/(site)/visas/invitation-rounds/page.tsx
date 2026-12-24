import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { LastVerified } from "@/components/site/LastVerified";
import { InvitationVolumeChart } from "@/components/site/InvitationVolumeChart";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { faqJsonLd, type FaqItem } from "@/lib/faq";
import { listPublishedInvitationRounds } from "@/lib/queries/public-visas";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { SITE_URL } from "@/lib/site-config";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "SkillSelect Invitation Rounds: Dates & Points Cut-Offs",
  description:
    "Selected published Australian SkillSelect invitation rounds since 2022: dates, invitations issued, and the minimum points cut-off for the subclass 189 and 491 skilled visas, with the latest round highlighted.",
  path: "/visas/invitation-rounds",
  type: "website",
});

const breadcrumbs = [
  { label: "Home", href: "/" },
  { label: "Visas", href: "/visas" },
  { label: "Invitation rounds" },
];

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function InvitationRoundsPage() {
  const rounds = (await listPublishedInvitationRounds()).filter((r) => !r.is_estimated);

  const byYear = new Map<string, typeof rounds>();
  for (const r of rounds) {
    const year = r.program_year ?? "Other";
    const list = byYear.get(year) ?? [];
    list.push(r);
    byYear.set(year, list);
  }
  const years = [...byYear.keys()].sort().reverse();

  const latestVerified =
    rounds.map((r) => r.last_verified_at).filter(Boolean).sort().reverse()[0] ??
    null;
  const sources = [
    ...new Set(rounds.map((r) => r.source_url).filter((u): u is string => !!u)),
  ];

  // Most recent round that has actually happened.
  const latestActual = rounds[0] ?? null;

  // Subclass 189 rounds, oldest first, for the volume chart.
  const chartBars = rounds
    .filter((r) => r.visa_code === "189" && r.invitations_issued != null)
    .map((r) => ({
      date: r.round_date,
      invitations: r.invitations_issued as number,
      isEstimated: r.is_estimated,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const actual189 = rounds.filter(
    (r) => r.visa_code === "189" && !r.is_estimated && r.invitations_issued != null,
  );
  const minVol = actual189.length
    ? Math.min(...actual189.map((r) => r.invitations_issued as number))
    : null;
  const maxVol = actual189.length
    ? Math.max(...actual189.map((r) => r.invitations_issued as number))
    : null;

  const faq: FaqItem[] = [
    {
      q: "How often are subclass 189 invitation rounds held?",
      a: "Home Affairs holds invitations periodically according to migration priorities and application volumes. Round timing varies by program year. State and territory nomination processes are separate; there is no guaranteed monthly or quarterly schedule.",
    },
    latestActual
      ? {
          q: "What was the minimum points score in the most recent round?",
          a: `The current federal points threshold is 65; the lowest published score for the ${fmtDate(latestActual.round_date)} subclass ${latestActual.visa_code} round was ${latestActual.min_points ?? "not recorded here"}. Occupation-specific results vary. An occupation absent from the official table has no published cut-off for that round.`,
        }
      : null,
    {
      q: "Why can the invited score be higher than 65?",
      a: "The federal minimum is an eligibility threshold, not an invitation guarantee. Selection depends on eligible occupations, program priorities, ranking and available invitations. Check the official occupation-specific result rather than applying a broad score to all ICT, accounting or trade applicants.",
    },
    minVol != null && maxVol != null
      ? {
          q: "How many invitations does a 189 round issue?",
          a: `It varies widely with how many applications are on hand and the size of that year's skilled migration allocation. Recent 189 rounds have ranged from about ${minVol.toLocaleString(
            "en-AU",
          )} invitations up to ${maxVol.toLocaleString(
            "en-AU",
          )}. The December 2022 round was the largest ever at around 35,000.`,
        }
      : null,
    {
      q: "When is the next subclass 189 round?",
      a: "No confirmed future round date is listed here. Check the official Home Affairs SkillSelect page for announcements and published results. Keep your EOI accurate and current in ImmiAccount.",
    },
    {
      q: "Where do these figures come from?",
      a: "The current round is checked against the Department of Home Affairs official results. Historical rows use the listed official or historical sources; the table is a selected history, not a complete record of every round.",
    },
  ].filter((x): x is FaqItem => x !== null);

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "SkillSelect invitation rounds",
    url: `${SITE_URL}/visas/invitation-rounds`,
    dateModified: latestVerified ?? undefined,
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={webPageJsonLd} />
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={faqJsonLd(faq)} />
      <Breadcrumbs items={breadcrumbs} />

      <h1 className="page-title">
        SkillSelect invitation rounds
      </h1>
      <p className="mt-2 font-body text-base text-slate">
        In periodic rounds, the Department of Home Affairs invites the highest-ranked
        SkillSelect candidates to apply for a skilled visa. This is the round-by-round
        selected published history since 2022: how many invitations went out, and the lowest points score
        that got one.{" "}
        <Link
          href="/visas/points-calculator"
          className="text-status-open underline underline-offset-2"
        >
          Work out your own points first
        </Link>
        .
      </p>

      {latestActual && (
        <div className="mt-8 rounded-2xl border border-status-open/30 bg-status-open/5 p-5">
          <p className="font-body text-xs font-semibold tracking-wide text-status-open uppercase">
            Latest round
          </p>
          <p className="mt-2 font-display text-xl font-semibold text-ink">
            {fmtDate(latestActual.round_date)} &middot; subclass {latestActual.visa_code}
            {latestActual.stream ? ` (${latestActual.stream})` : ""}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-4 font-utility text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs tracking-wide text-slate uppercase">Invitations</dt>
              <dd className="mt-0.5 text-lg text-ink">
                {latestActual.invitations_issued?.toLocaleString("en-AU") ?? "Not published"}
              </dd>
            </div>
            <div>
              <dt className="text-xs tracking-wide text-slate uppercase">Lowest published score</dt>
              <dd className="mt-0.5 text-lg text-ink">{latestActual.min_points ?? "Not published"}</dd>
            </div>
            <div>
              <dt className="text-xs tracking-wide text-slate uppercase">Program year</dt>
              <dd className="mt-0.5 text-lg text-ink">{latestActual.program_year ?? "—"}</dd>
            </div>
          </dl>
          {latestActual.occupation_notes && (
            <p className="mt-3 font-body text-sm text-slate">
              {latestActual.occupation_notes}
            </p>
          )}
        </div>
      )}

      {chartBars.length >= 2 && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold text-ink">
            189 invitation volume by round
          </h2>
          <p className="mt-1 font-body text-sm text-slate">
            Published invitation totals vary with program needs. These are invitations, not visa grants.
          </p>
          <InvitationVolumeChart bars={chartBars} />
        </section>
      )}

      {rounds.length === 0 ? (
        <p className="mt-8 font-body text-base text-slate">
          No rounds published yet.
        </p>
      ) : (
        <div className="mt-12 flex flex-col gap-10">
          {years.map((year) => (
            <section key={year}>
              <h2 className="mb-4 font-body text-xs font-semibold tracking-wide text-slate uppercase">
                {year === "Other" ? "Other rounds" : `${year} program year`}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse font-utility text-sm">
<caption className="sr-only">SkillSelect invitation rounds: date, stream, invitations issued and minimum points</caption>
                  <thead>
                    <tr className="border-b border-ink/15 text-left text-xs tracking-wide text-slate uppercase">
                      <th scope="col" className="py-2 pr-4 font-semibold">Round date</th>
                      <th scope="col" className="py-2 pr-4 font-semibold">Visa</th>
                      <th scope="col" className="py-2 pr-4 font-semibold">Stream</th>
                      <th scope="col" className="py-2 pr-4 font-semibold">Invitations</th>
                      <th scope="col" className="py-2 font-semibold">Min points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byYear.get(year)!.map((r) => (
                      <tr key={r.id} className="border-b border-ink/10 align-top">
                        <td className="py-2 pr-4 whitespace-nowrap">
                          {new Date(r.round_date).toLocaleDateString("en-AU", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-2 pr-4 whitespace-nowrap">
                          {r.visa ? (
                            <Link
                              href={`/visas/${r.visa.slug}`}
                              className="text-status-open underline underline-offset-2"
                            >
                              {r.visa_code}
                            </Link>
                          ) : (
                            r.visa_code
                          )}
                        </td>
                        <td className="py-2 pr-4">{r.stream ?? "—"}</td>
                        <td className="py-2 pr-4">
                          {r.invitations_issued?.toLocaleString("en-AU") ?? "—"}
                        </td>
                        <td className="py-2">
                          {r.min_points ?? "—"}
                          {r.occupation_notes && (
                            <span className="mt-0.5 block text-xs text-slate">
                              {r.occupation_notes}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="mt-10 border-l-2 border-status-open bg-status-open/5 p-4">
        <h2 className="font-display text-lg font-semibold text-ink">Check the official results</h2>
        <p className="mt-2 font-body text-sm text-slate">
          Historical results are not predictions. From 28 November 2026, manage your EOI
          through ImmiAccount. The new federal points test begins on 1 July 2027.{" "}
          <Link href="/visas/points-calculator" className="text-status-open underline underline-offset-2">
            Check the points test and transition dates
          </Link>
          .{" "}
          <a href="https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect/rounds/invitation-rounds"
             className="text-status-open underline underline-offset-2" target="_blank" rel="noopener noreferrer">
            Home Affairs published round results
          </a>.
        </p>
      </div>

      <section className="mt-12">
        <h2 className="font-display text-xl font-semibold text-ink">
          Common questions
        </h2>
        <dl className="mt-4 flex flex-col gap-6">
          {faq.map((f) => (
            <div key={f.q}>
              <dt className="font-body text-base font-semibold text-ink">{f.q}</dt>
              <dd className="mt-1 font-body text-sm text-slate">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-2">
        <LastVerified date={latestVerified} sources={sources} />
      </div>

      <p className="mt-6 font-body text-xs text-slate">
        This is general information, not immigration advice, and Where To
        Apply is not a registered migration agent. Points cut-offs and round
        timing are historical data, not a guarantee for any
        future round — always confirm current SkillSelect rules on the
        Department of Home Affairs website or with a registered migration
        agent (check their MARN on the OMARA website) before you apply.
      </p>
    </main>
  );
}
