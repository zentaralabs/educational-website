import {
  buildCourseOverview,
  readingUnits,
} from "@/features/universities/course-overview";

export function ReadableCourseText({
  text,
  small = false,
  bullets = false,
}: {
  text: string;
  small?: boolean;
  bullets?: boolean;
}) {
  return (
    <div
      className={`max-w-[68ch] space-y-3 whitespace-pre-line font-body leading-relaxed ${small ? "text-sm text-slate" : "text-base text-ink"}`}
    >
      {readingUnits(text, bullets).map((unit, index) =>
        unit.kind === "list" ? (
          <ul
            key={index}
            role="list"
            className="list-none overflow-hidden rounded-lg border border-line/70"
          >
            {unit.items.map((item, itemIndex) => (
              <li
                key={itemIndex}
                className="grid grid-cols-[0.375rem_minmax(0,1fr)] items-start gap-3 px-3 py-3 odd:bg-[#e7f4ea] even:bg-[#f7faf7] sm:px-4"
              >
                <span
                  aria-hidden="true"
                  className="mt-[0.65em] size-1.5 rounded-full bg-status-open/70"
                />
                <div className={item.label
                  ? "grid min-w-0 gap-1 break-words text-sm leading-relaxed md:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)] md:gap-4"
                  : "min-w-0 break-words text-sm leading-relaxed"}>
                  {item.label && (
                    <strong className="font-semibold text-ink">
                      {item.label}:
                    </strong>
                  )}
                  <span className="min-w-0 break-words">{item.text}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p key={index}>{unit.text}</p>
        ),
      )}
    </div>
  );
}

export function ProgramOverview({ description }: { description: string }) {
  const { lead, details, sourceNote, compact } =
    buildCourseOverview(description);
  if (compact) return <ReadableCourseText text={lead} />;

  return (
    <div className="space-y-5">
      {lead && (
        <div className="rounded-xl border border-line bg-mist/40 px-4 py-4 sm:px-5">
          <p className="mb-2 font-utility text-[0.7rem] font-semibold uppercase tracking-wider text-status-open">
            Course overview
          </p>
          <ReadableCourseText text={lead} />
        </div>
      )}
      {details.length > 0 && (
        <div>
          <p className="mb-3 font-body text-sm text-slate">
            Explore the details relevant to your application.
          </p>
          <div className="divide-y divide-line rounded-xl border border-line bg-paper">
            {details.map(({ title, text }, index) => (
              <details key={index} className="group px-4 sm:px-5">
                <summary className="flex cursor-pointer list-none items-center gap-3 py-4 font-body text-sm font-semibold text-ink hover:text-status-open focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-status-open [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden="true"
                    className="font-utility text-xs font-medium tabular-nums text-status-open"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1 text-base">{title}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="size-5 shrink-0 text-status-open transition-transform group-open:rotate-180"
                  >
                    <path
                      d="m5 8 5 5 5-5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </summary>
                <div className="border-t border-line pb-5 pt-4 sm:pl-8">
                  <ReadableCourseText text={text} bullets />
                </div>
              </details>
            ))}
          </div>
        </div>
      )}
      {sourceNote && (
        <p className="max-w-[68ch] font-body text-xs leading-relaxed text-slate">
          {sourceNote}
        </p>
      )}
    </div>
  );
}
