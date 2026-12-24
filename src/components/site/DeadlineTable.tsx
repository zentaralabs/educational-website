import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import {
  deadlineBadgeStatus,
  formatDeadlineDate,
  type DeadlineDateKind,
} from "@/lib/deadline-status";

export type DeadlineRowItem = {
  id: string;
  /** Left-hand descriptor. The calendar passes the university name plus
   * intake type; the profile adds degree level and application platform. */
  label: React.ReactNode;
  deadlineDate: string;
  isRolling: boolean;
  dateKind: DeadlineDateKind;
  notes?: string | null;
  /** When set the whole row becomes a link (the calendar page). */
  href?: string;
};

/**
 * The shared deadline row used by the calendar, the university profile, and
 * the per-university deadlines page. The date is the element a visitor came
 * for, so it is the loudest thing in the row and the intake label is the
 * muted one.
 *
 * A row shows which of two things its date is. A `closing_date` is published
 * by the university, so it gets the full treatment: the day, in ink, under
 * the passport-stamp StatusBadge (Section 7), where OPEN/UPCOMING/CLOSED is
 * a true statement. A `recommended` date is our own apply-by guidance, so it
 * drops to the month, sits in slate, and carries a quiet "Recommended" marker
 * instead of a stamp — the stamp now means something precisely because it
 * does not appear on every row.
 */
export function DeadlineTable({
  items,
  labelHeading = "Intake",
  pulseOnOpen = false,
}: {
  items: DeadlineRowItem[];
  labelHeading?: string;
  /** The animated dot beside an open date. Deliberately limited to the
   * deadline calendar — see the motion note in globals.css. */
  pulseOnOpen?: boolean;
}) {
  if (items.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-md border border-line">
      <div className="flex items-center justify-between gap-4 border-b border-line bg-mist px-4 py-2 font-body text-xs font-semibold tracking-wide text-slate uppercase">
        <span>{labelHeading}</span>
        <span>Apply by</span>
      </div>

      {items.map((item) => {
        const status = deadlineBadgeStatus(item.deadlineDate, item.isRolling);
        const verified = item.dateKind === "closing_date";
        const body = (
          <>
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <span className="font-body text-sm font-medium text-ink">{item.label}</span>
              <span className="flex flex-shrink-0 items-center gap-3">
                <span
                  className={`flex items-center gap-1.5 font-utility text-base font-semibold tabular-nums ${
                    verified ? "text-ink" : "text-slate"
                  }`}
                >
                  {pulseOnOpen && verified && status === "open" && (
                    <span
                      aria-hidden="true"
                      className="animate-pulse-dot h-1.5 w-1.5 rounded-full bg-status-open"
                    />
                  )}
                  {verified ? (
                    <time dateTime={item.deadlineDate}>
                      {formatDeadlineDate(item.deadlineDate, item.dateKind)}
                    </time>
                  ) : (
                    // The leading "~" is decoration a screen reader would read
                    // as a stray character, so the honest wording is spoken
                    // instead of spelled.
                    <>
                      <span aria-hidden="true">
                        {formatDeadlineDate(item.deadlineDate, item.dateKind)}
                      </span>
                      <span className="sr-only">
                        around{" "}
                        {new Date(item.deadlineDate).toLocaleDateString("en-AU", {
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                    </>
                  )}
                </span>
                {verified ? (
                  <StatusBadge status={status} />
                ) : (
                  <span className="font-body text-xs text-slate">
                    Recommended
                  </span>
                )}
              </span>
            </div>
            {item.notes && (item.href ? (
              <p className="mt-1.5 font-body text-xs text-slate">{item.notes}</p>
            ) : (
              <details className="mt-2">
                <summary className="cursor-pointer font-body text-xs font-medium text-status-open">Application notes</summary>
                <p className="mt-2 max-w-[68ch] font-body text-xs leading-relaxed text-slate">{item.notes}</p>
              </details>
            ))}
          </>
        );

        const className =
          "block border-b border-line/70 border-l-4 px-4 py-3 last:border-b-0";

        return item.href ? (
          <Link
            key={item.id}
            href={item.href}
            className={`${className} transition-colors duration-150 hover:bg-ink/[0.03]`}
            style={{ borderLeftColor: verified ? `var(--color-status-${status})` : "var(--color-line)" }}
          >
            {body}
          </Link>
        ) : (
          <div
            key={item.id}
            className={className}
            style={{ borderLeftColor: verified ? `var(--color-status-${status})` : "var(--color-line)" }}
          >
            {body}
          </div>
        );
      })}
    </div>
  );
}
