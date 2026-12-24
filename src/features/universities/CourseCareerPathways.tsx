import Link from "next/link";
import type { ProgramOccupation } from "@/lib/queries/public-programs";
import { ReadableCourseText } from "@/features/universities/ProgramOverview";

const steps = [
  { title: "Explore a career", text: "Compare related occupations and their actual responsibilities." },
  { title: "Check professional requirements", text: "Confirm course accreditation, registration, and the assessing authority’s criteria." },
  { title: "Check visa criteria", text: "Check the occupation list and visa-specific eligibility. A course alone does not guarantee a visa." },
];

export function CourseCareerPathways({ occupations }: { occupations: ProgramOccupation[] }) {
  const entries = occupations.filter((entry) => entry.occupation !== null);
  if (!entries.length) return null;

  return (
    <div className="space-y-7">
      <div>
        <h3 className="mb-2 font-body text-lg font-semibold text-ink">How to explore a pathway</h3>
        <p className="mb-5 max-w-[68ch] font-body text-sm text-slate">
          These roles are suggested by course-title evidence, not confirmed professional or migration eligibility.
        </p>
        <ol className="space-y-0">
          {steps.map(({ title, text }, index) => (
            <li key={title} className="relative grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-4 pb-5 last:pb-0">
              {index < steps.length - 1 && (
                <span aria-hidden="true" className="absolute bottom-0 left-[0.9375rem] top-8 w-0.5 bg-line" />
              )}
              <span aria-hidden="true" className="relative flex size-8 items-center justify-center rounded-full bg-brand font-utility text-sm font-semibold text-paper">
                {index + 1}
              </span>
              <div className="pt-0.5">
                <p className="font-body text-sm font-semibold text-ink">{title}</p>
                <p className="mt-1 max-w-[68ch] font-body text-sm leading-relaxed text-slate">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-body text-lg font-semibold text-ink">Related occupations</h3>
          <p className="font-utility text-xs text-slate">{entries.length} {entries.length === 1 ? "role" : "roles"}</p>
        </div>
        <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper">
          {entries.map(({ occupation, pathway_note }) => {
            if (!occupation) return null;
            const lists = [
              occupation.mltssl && "MLTSSL",
              occupation.stsol && "STSOL",
              occupation.rol && "ROL",
              occupation.csol && "CSOL",
            ].filter(Boolean) as string[];
            const note = pathway_note?.trim() || occupation.visa_pathway_note?.trim() || occupation.summary?.trim();
            return (
              <article key={occupation.slug} className="px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0">
                    <h4 className="font-body text-base font-semibold text-ink">
                      <Link href={`/occupations/${occupation.slug}`} className="underline decoration-status-open/30 underline-offset-4 hover:decoration-status-open focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-status-open">
                        {occupation.name}
                      </Link>
                    </h4>
                    <p className="mt-1 font-utility text-xs text-slate">ANZSCO {occupation.anzsco_code}</p>
                  </div>
                  {lists.length > 0 && (
                    <div className="flex flex-wrap gap-1.5" aria-label="Skilled occupation lists">
                      {lists.map((list) => (
                        <span key={list} className="rounded-md bg-mist px-2 py-1 font-utility text-xs text-slate">{list}</span>
                      ))}
                    </div>
                  )}
                </div>
                {occupation.assessing_authority && (
                  <p className="mt-2 font-body text-sm text-slate">
                    <span className="font-semibold text-ink">Assessing authority:</span> {occupation.assessing_authority}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-start gap-x-5 gap-y-2">
                  <Link href={`/occupations/${occupation.slug}`} className="font-body text-sm font-semibold text-status-open underline underline-offset-4" aria-label={`View ${occupation.name} occupation guide`}>
                    View occupation guide →
                  </Link>
                </div>
                {note && (
                  <details className="group mt-3 border-t border-line pt-2">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2 font-body text-sm font-semibold text-ink hover:text-status-open focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-status-open [&::-webkit-details-marker]:hidden">
                      Assessment and visa notes
                      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5 shrink-0 text-status-open transition-transform group-open:rotate-180">
                        <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </summary>
                    <div className="pb-2 pt-2">
                      <ReadableCourseText text={note} bullets small />
                    </div>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      </div>
      <p className="max-w-[68ch] font-body text-xs leading-relaxed text-slate">
        List membership can change and does not guarantee an invitation. Read the{" "}
        <Link href="/guides/skilled-occupation-lists-explained" className="underline underline-offset-2 hover:text-ink">skilled occupation lists guide</Link>
        {" "}and use the{" "}
        <Link href="/visas/points-calculator" className="underline underline-offset-2 hover:text-ink">points calculator</Link>
        {" "}before relying on this information for a visa decision.
      </p>
    </div>
  );
}
