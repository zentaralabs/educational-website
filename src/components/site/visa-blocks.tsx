import { GuideContent } from "@/components/site/GuideContent";
import { SectionHeading } from "@/components/site/SectionHeading";

/** Eligibility rules remain ordinary reference information, not completed
 *  checks. Render the existing Markdown as-is, including any caveats or
 *  links following a list. */
export function EligibilityChecklist({
  content,
  heading = "Eligibility checklist",
}: {
  content: string;
  heading?: string;
}) {
  return (
    <section>
      <SectionHeading>{heading}</SectionHeading>
      <GuideContent content={content} scanLists />
    </section>
  );
}

export type VisaStream = {
  name: string;
  description: string;
  duration: string | null;
};

/** Sidebar cards for a multi-stream visa. Hidden when there are no streams. */
export function VisaStreams({ streams }: { streams: VisaStream[] | null }) {
  if (!streams || streams.length === 0) {
    return null;
  }
  return (
    <section>
      <SectionHeading>Visa streams</SectionHeading>
      <div className="flex flex-col gap-3">
        {streams.map((s) => (
          <div
            key={s.name}
            className="rounded-xl border border-line bg-mist p-4"
          >
            <p className="font-body text-[0.95rem] font-semibold text-ink">
              {s.name}
            </p>
            <p className="mt-1 font-body text-sm leading-relaxed text-slate">
              {s.description}
            </p>
            {s.duration && (
              <p className="mt-2 inline-block rounded-full bg-paper px-2.5 py-1 font-utility text-xs font-semibold tracking-wide text-status-open">
                {s.duration}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
