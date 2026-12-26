import { formatCurrency } from "@/lib/format";
import { Fact } from "@/components/site/ProfileSection";

export type AtAGlanceProps = {
  tuition: number | null;
  tuitionIsFrom: boolean;
  currency: string;
  applicationFee: number | null;
  budgetLow: number | null;
  budgetHigh: number | null;
  ielts: number | null;
  pte: number | null;
  selectivity: string | null;
  intakeTypes: string[];
  degreeLevels: string[];
  isGo8: boolean;
  isRegional: boolean;
  isMetro: boolean;
};

/** Compact "should I apply here?" summary shown near the top of a university
 * profile: a scannable fact grid plus derived fit signals. Every fact here
 * is repeated in more detail lower down the page; this is the at-a-glance
 * layer, per the homepage/university-page review. */
export function UniversityAtAGlance(p: AtAGlanceProps) {
  // IELTS bands are conventionally written to one decimal (6.0, 6.5); PTE is a
  // whole number.
  const ieltsLabel = p.ielts != null ? `IELTS ${p.ielts.toFixed(1)}` : null;
  const pteLabel = p.pte != null ? `PTE ${p.pte}` : null;
  const english = [ieltsLabel, pteLabel].filter(Boolean).join(" · ");

  const goodFor: string[] = [];
  if (p.isGo8) goodFor.push("Research reputation and global rankings");
  if (p.isRegional)
    goodFor.push("Potential regional study benefits; check the campus and eligibility");
  if (p.tuition != null && p.tuition < 35_000 && !p.isGo8)
    goodFor.push(
      `Lower tuition, from ${formatCurrency(p.tuition, p.currency)}/yr`,
    );
  if (p.intakeTypes.length >= 2) goodFor.push("More than one intake a year");
  if (p.applicationFee === 0) goodFor.push("No application fee");
  if ((p.ielts != null && p.ielts <= 6.0) || (p.pte != null && p.pte <= 50)) {
    goodFor.push(`Accepts ${[ieltsLabel, pteLabel].filter(Boolean).join(" or ")}`);
  }
  if (p.selectivity === "Broadly accessible")
    goodFor.push("More open admissions across most courses");

  const weakerFor: string[] = [];
  if (p.isGo8 || (p.tuition != null && p.tuition >= 45_000))
    weakerFor.push("The lowest possible tuition budget");
  if (p.isMetro)
    weakerFor.push("Regional migration points, if you study on the metro campus");
  if (p.intakeTypes.length === 1)
    weakerFor.push("A mid-year start, if only one intake runs");
  if ((p.ielts != null && p.ielts >= 7.0) || (p.pte != null && p.pte >= 65))
    weakerFor.push("Applicants below the listed English requirements");

  return (
    <section className="mt-4 rounded-xl border border-line bg-mist/25 p-4 sm:p-5">
      <h2 className="mb-4 font-display text-2xl font-semibold text-ink sm:text-[1.75rem]">
        At a glance
      </h2>
      <dl className="grid grid-cols-2 gap-x-4 border-t border-line sm:grid-cols-3 sm:gap-x-6">
        <Fact
          label="International tuition"
          value={
            p.tuition != null
              ? `${p.tuitionIsFrom ? "from " : ""}${formatCurrency(p.tuition, p.currency)}/yr`
              : null
          }
        />
        <Fact
          label="First-year budget"
          value={
            p.budgetLow != null && p.budgetHigh != null
              ? `${formatCurrency(p.budgetLow, "AUD")} to ${formatCurrency(p.budgetHigh, "AUD")}`
              : null
          }
        />
        <Fact label="English (minimum)" value={english || null} />
        <Fact
          label="Application fee"
          value={
            p.applicationFee == null
              ? null
              : p.applicationFee === 0
                ? "None"
                : formatCurrency(p.applicationFee, p.currency)
          }
        />
        <Fact
          label="Intakes"
          value={p.intakeTypes.length ? p.intakeTypes.join(" · ") : null}
        />
        <Fact
          label="Listed location (indicative)"
          value={p.isMetro ? "Metro" : p.isRegional ? "Likely regional" : null}
        />
        <Fact label="Selectivity" value={p.selectivity} />
        <Fact
          label="Degree levels"
          value={p.degreeLevels.length ? p.degreeLevels.join(", ") : null}
        />
      </dl>

      {(goodFor.length > 0 || weakerFor.length > 0) && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {goodFor.length > 0 && (
            <div className="border-t-2 border-status-open pt-3">
              <p className="font-body text-sm font-semibold tracking-wider text-status-open uppercase">
                Good for
              </p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {goodFor.map((g) => (
                  <li
                    key={g}
                    className="flex gap-2.5 font-body text-base leading-snug text-ink"
                  >
                    <span aria-hidden className="font-semibold text-status-open">✓</span>
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {weakerFor.length > 0 && (
            <div className="border-t-2 border-status-closed pt-3">
              <p className="font-body text-sm font-semibold tracking-wider text-status-closed uppercase">
                Weaker fit for
              </p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {weakerFor.map((w) => (
                  <li
                    key={w}
                    className="flex gap-2.5 font-body text-base leading-snug text-ink"
                  >
                    <span aria-hidden className="font-semibold text-status-closed">✕</span>
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      <p className="mt-3 font-body text-sm text-slate">
        Derived from the data on this page. Individual courses set their own
        fees, entry scores, and intakes, so check the ones you are applying to.
      </p>
    </section>
  );
}
