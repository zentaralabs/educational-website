"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { ScorePanel, workspaceClass, fieldClass } from "@/features/visas/calculators/ScorePanel";

type Opt = { label: string; points: number };

type Field = {
  key: string;
  label: string;
  help?: string;
  options: Opt[];
};

const FIELDS: Field[] = [
  {
    key: "age",
    label: "Age at invitation",
    options: [
      { label: "18 to 24", points: 25 },
      { label: "25 to 32", points: 30 },
      { label: "33 to 39", points: 25 },
      { label: "40 to 44", points: 15 },
      { label: "45 or older (not eligible at invitation)", points: 0 },
    ],
  },
  {
    key: "english",
    label: "English level",
    help: "IELTS minimum in each skill: Competent 6, Proficient 7, Superior 8. For PTE and other tests, confirm the current Home Affairs thresholds for your test date.",
    options: [
      { label: "Competent", points: 0 },
      { label: "Proficient", points: 10 },
      { label: "Superior", points: 20 },
    ],
  },
  {
    key: "expOverseas",
    label: "Skilled employment outside Australia (last 10 years)",
    options: [
      { label: "Less than 3 years", points: 0 },
      { label: "3 to 4 years", points: 5 },
      { label: "5 to 7 years", points: 10 },
      { label: "8 years or more", points: 15 },
    ],
  },
  {
    key: "expAustralia",
    label: "Skilled employment in Australia (last 10 years)",
    help: "Australian and overseas experience points are added, then capped at 20 in total.",
    options: [
      { label: "Less than 1 year", points: 0 },
      { label: "1 to 2 years", points: 5 },
      { label: "3 to 4 years", points: 10 },
      { label: "5 to 7 years", points: 15 },
      { label: "8 years or more", points: 20 },
    ],
  },
  {
    key: "qualification",
    label: "Highest qualification",
    options: [
      { label: "None of these", points: 0 },
      { label: "Diploma or trade qualification (Australian)", points: 10 },
      { label: "Qualification recognised by your assessing authority", points: 10 },
      { label: "Bachelor or Master degree", points: 15 },
      { label: "Doctorate (PhD)", points: 20 },
    ],
  },
  {
    key: "ausStudy",
    label: "Australian study requirement",
    help: "At least two academic years of study in Australia toward the degree, diploma, or trade qualification you use.",
    options: [
      { label: "Not met", points: 0 },
      { label: "Met (2+ years studied in Australia)", points: 5 },
    ],
  },
  {
    key: "specialist",
    label: "Specialist education qualification",
    help: "A Master by research or a Doctorate from an Australian institution in a science, technology, engineering, mathematics, or specified IT field, with 2+ years of study in Australia.",
    options: [
      { label: "No", points: 0 },
      { label: "Yes", points: 10 },
    ],
  },
  {
    key: "regionalStudy",
    label: "Studied in a designated regional area",
    options: [
      { label: "No", points: 0 },
      { label: "Yes", points: 5 },
    ],
  },
  {
    key: "professionalYear",
    label: "Completed a Professional Year in Australia",
    help: "A 12-month Professional Year program in accounting, engineering, or IT.",
    options: [
      { label: "No", points: 0 },
      { label: "Yes", points: 5 },
    ],
  },
  {
    key: "naati",
    label: "Credentialled community language (NAATI)",
    options: [
      { label: "No", points: 0 },
      { label: "Yes", points: 5 },
    ],
  },
  {
    key: "partner",
    label: "Partner",
    options: [
      { label: "Partner is not skilled and does not have competent English", points: 0 },
      { label: "Partner has competent English only", points: 5 },
      { label: "Single, or partner is an Australian citizen or permanent resident", points: 10 },
      { label: "Skilled partner (under 45, competent English, positive skills assessment)", points: 10 },
    ],
  },
  {
    key: "nomination",
    label: "Nomination or sponsorship",
    help: "State nomination applies to the subclass 190. Regional nomination or eligible family sponsorship applies to the subclass 491.",
    options: [
      { label: "None (subclass 189)", points: 0 },
      { label: "State or territory nomination (subclass 190)", points: 5 },
      { label: "Regional nomination or family sponsorship (subclass 491)", points: 15 },
    ],
  },
];

const GROUPS = [
  { title: "Personal details & experience", fields: FIELDS.slice(0, 4) },
  { title: "Education & additional points", fields: FIELDS.slice(4, 10) },
  { title: "Partner & visa pathway", fields: FIELDS.slice(10) },
];

export function PointsCalculator() {
  const [idx, setIdx] = useState<Partial<Record<string, number>>>({});
  const usedRef = useRef(false);
  const markUsed = () => {
    if (usedRef.current) return;
    usedRef.current = true;
    trackEvent("calculator_used", { calculator: "points" });
  };

  const points = (field: Field) => field.options[idx[field.key] ?? -1]?.points;
  const answered = FIELDS.filter(f => points(f) !== undefined).length;
  const work = Math.min((points(FIELDS[2]) ?? 0) + (points(FIELDS[3]) ?? 0), 20);
  const selectedTotal = work + FIELDS.filter(f => !["expOverseas", "expAustralia"].includes(f.key))
    .reduce((sum, f) => sum + (points(f) ?? 0), 0);
  const ageIneligible = idx.age === 4;
  const total = answered === FIELDS.length && !ageIneligible ? selectedTotal : null;
  const note = ageIneligible
    ? "These points-tested visas require you to be under 45 at invitation."
    : total === null
      ? "Complete all 12 fields to see your score. Choose zero-point options when they apply."
      : total < 65
        ? "Below the current 65-point minimum. Check your eligible claims."
        : "Meets the 65-point threshold only. It does not establish eligibility or guarantee an invitation.";

  return (
    <section aria-labelledby="federal-form-heading" className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="federal-form-heading" className="font-display text-xl font-semibold">Estimate your federal score</h2>
        <button type="button" onClick={() => setIdx({})} className="min-h-11 shrink-0 px-2 text-xs font-medium text-status-open underline underline-offset-2 sm:text-sm">Reset answers</button>
      </div>
      <div className={workspaceClass}>
        <div className="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24">
          <ScorePanel title="Your federal score" total={total} answered={answered} count={FIELDS.length} note={note} testId="federal-total">
            <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-slate">Current minimum: 65 points. <Link href="/visas/invitation-rounds" className="font-medium text-status-open underline underline-offset-2">View invitation rounds</Link>.</p>
          </ScorePanel>
        </div>
        <div className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1">
          {GROUPS.map(group => (
            <fieldset key={group.title} className="min-w-0 rounded-lg border border-line p-4">
              <legend className="px-1.5 text-sm font-semibold text-ink">{group.title}</legend>
              <div className="grid items-start gap-4 sm:grid-cols-2">
                {group.fields.map(f => (
                  <div key={f.key} className="min-w-0">
                    <label htmlFor={`federal-${f.key}`} className="mb-1.5 block text-sm font-semibold text-ink">{f.label}</label>
                    <select
                      id={`federal-${f.key}`}
                      value={idx[f.key] ?? ""}
                      aria-describedby={f.help ? `federal-help-${f.key}` : undefined}
                      onChange={e => {
                        markUsed();
                        setIdx(v => ({ ...v, [f.key]: e.target.value === "" ? undefined : Number(e.target.value) }));
                      }}
                      className={fieldClass}
                    >
                      <option value="">Select your answer</option>
                      {f.options.map((o, i) => (
                        <option key={i} value={i}>{o.label} ({o.points} pts)</option>
                      ))}
                    </select>
                    {f.help && <p id={`federal-help-${f.key}`} className="mt-1.5 text-xs leading-relaxed text-slate">{f.help}</p>}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          <p className="text-sm text-slate">Check the full visa requirements: <Link href="/visas/skilled-independent-189" className="text-status-open underline">189</Link> · <Link href="/visas/skilled-nominated-190" className="text-status-open underline">190</Link> · <Link href="/visas/skilled-work-regional-491" className="text-status-open underline">491</Link>.</p>
          <a href="#calculator-score" className="block rounded-md bg-status-open px-4 py-3 text-center text-sm font-semibold text-white lg:hidden">{total === null ? "View score & progress" : `View your score · ${total} points`}</a>
        </div>
      </div>
    </section>
  );
}
