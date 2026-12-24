import { EyeIcon } from "@/components/site/icons";
import { GuideContent } from "@/components/site/GuideContent";

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Recognise the editorial structure of the student-visa walkthrough without
 * inventing timing estimates or hiding other visa notes. If the source changes,
 * use the full markdown rather than presenting an outdated summary.
 */
export function splitStudentWalkthrough(content: string) {
  const parts = content.trim().split(/\r?\n\s*\r?\n/);
  const correction = parts.findIndex((part) =>
    /^\*\*December 2026 correction:\*\*/i.test(part),
  );
  const divider = parts.findIndex((part) => /^---+$/.test(part.trim()));
  if (correction < 1 || divider !== correction + 1 || parts.length !== divider + 4) return null;
  const menu = parts.slice(0, correction).join("\n\n");
  const [booking, decision, caveat] = parts.slice(divider + 1);
  if (
    !/September 2026 walkthrough of ImmiAccount/i.test(menu) ||
    !/within a week of lodging the visa/i.test(booking) ||
    !/about 5 minutes in and out/i.test(booking) ||
    !/roughly 21 to 25 days/i.test(decision) ||
    !/not a guarantee/i.test(decision) ||
    !/one applicant's experience, not a statistical average/i.test(caveat)
  ) return null;

  return {
    correction: parts[correction],
    menu,
    experience: [booking, decision, caveat].join("\n\n"),
    caveat,
    processingLink: decision.match(/\[Global Visa Processing Times\]\((https:\/\/immi\.homeaffairs\.gov\.au\/[^)\s]+)\)/i)?.[1],
  };
}

/** Historical first-hand observations, separate from official requirements. */
export function FieldNotes({
  heading = "What we found",
  observedBy,
  date,
  content,
}: {
  heading?: string;
  observedBy?: string;
  date?: string | null;
  content: string;
}) {
  if (!content.trim()) return null;
  const walkthrough = splitStudentWalkthrough(content);

  return (
    <aside className="mt-8 rounded-xl border border-line bg-paper p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="flex items-center gap-2 font-body text-base font-semibold text-ink">
          <EyeIcon className="h-4 w-4 text-brand" />
          {heading}
        </h2>
        {(observedBy || date) && (
          <p className="text-xs text-slate">
            {observedBy && <>Observed by {observedBy}</>}
            {observedBy && date && " · "}
            {date && <>Observed <time dateTime={date}>{formatDate(date)}</time></>}
          </p>
        )}
      </div>
      {walkthrough ? (
        <div className="mt-4 space-y-4">
          <section className="rounded-lg border border-line border-l-4 border-l-brand bg-mist/50 p-4 [&_.prose-guide]:text-sm">
            <GuideContent content={walkthrough.correction} />
          </section>
          <section aria-label="One applicant's experience">
            <h3 className="font-body text-sm font-semibold text-ink">One applicant&rsquo;s timeline</h3>
            <ol className="mt-2 grid gap-2 sm:grid-cols-3" role="list">
              {[
                ["Within a week", "Biometrics booked after lodging"],
                ["About 5 minutes", "Biometrics appointment"],
                ["About 3 weeks", "Decision after biometrics"],
              ].map(([value, label]) => (
                <li key={label} className="rounded-lg border border-line bg-mist/50 px-3 py-3">
                  <p className="font-body text-base font-semibold text-ink">{value}</p>
                  <p className="mt-1 text-sm leading-snug text-slate">{label}</p>
                </li>
              ))}
            </ol>
            <p className="mt-2 text-sm leading-relaxed text-slate">{walkthrough.caveat} Timing varies; this is not a guarantee.{walkthrough.processingLink && <> <a className="font-medium text-brand underline underline-offset-2" href={walkthrough.processingLink}>Official processing times ↗</a></>}</p>
          </section>
          <details className="rounded-lg border border-line px-3 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-ink">Read the original walkthrough and processing-time notes</summary>
            <div className="mt-3 space-y-4 border-t border-line pt-3">
              <div>
                <h3 className="mb-2 text-sm font-semibold text-ink">Historical ImmiAccount walkthrough</h3>
                <GuideContent content={walkthrough.menu} />
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold text-ink">Applicant experience and official processing information</h3>
                <GuideContent content={walkthrough.experience} />
              </div>
            </div>
          </details>
        </div>
      ) : (
        <div className="mt-3 rounded-lg bg-mist/40 p-3 sm:p-4">
          <GuideContent content={content} />
        </div>
      )}
    </aside>
  );
}
