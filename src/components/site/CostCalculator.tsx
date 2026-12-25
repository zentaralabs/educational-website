"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { trackEvent } from "@/lib/analytics";
import { CITY_COSTS } from "@/lib/cities";
import { formatCurrency } from "@/lib/format";
import { calculateStudyTuition } from "@/lib/study-budget";

export type CalcUniversity = { slug: string; name: string; minTuition: number | null };

const FINANCIAL_CAPACITY_12MO = 29_710; // Home Affairs, primary applicant
const STANDARD_OFFSHORE_VISA_FEE = 2_500; // ordinary base charge; checked 24 Dec 2026
const FEES_URL = "https://immi.homeaffairs.gov.au/visas/getting-a-visa/fees-and-charges/current-visa-pricing";
const STUDENT_URL = "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500";
const FAMILY_URL = "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/changes-to-student-visa-application-rules-500-590/family-members";
const SETUP_ONE_OFF = 1_500; // separate allowance for non-recurring setup, not ongoing rent

// Rough return economy airfare to Australia, AUD. Wide ranges in reality.
const FLIGHTS: Record<string, { label: string; cost: number }> = {
  se_asia: { label: "Southeast Asia / China", cost: 1_000 },
  south_asia: { label: "South Asia (India, Nepal, Pakistan, Bangladesh, Sri Lanka)", cost: 1_200 },
  middle_east: { label: "Middle East", cost: 1_400 },
  europe: { label: "Europe / UK", cost: 1_600 },
  africa: { label: "Africa", cost: 1_800 },
  americas: { label: "North or South America", cost: 2_000 },
  other: { label: "Somewhere else", cost: 1_500 },
};

// Rough annual single-student OSHC allowance, not a provider quote.
const OSHC_SINGLE = 650;

type AccomKey = "shared" | "studio" | "oncampus";
const ACCOM: { key: AccomKey; label: string }[] = [
  { key: "shared", label: "Room in a shared house" },
  { key: "studio", label: "Studio or one-bedroom" },
  { key: "oncampus", label: "On-campus / student accommodation" },
];

const REGIONAL = {
  slug: "regional",
  name: "A regional city or town",
  rentSharedLow: 180,
  rentSharedHigh: 300,
  rentStudioLow: 320,
  rentStudioHigh: 480,
  food: 110,
  transport: 30,
  utilities: 35,
  phoneInternet: 15,
  entertainment: 60,
};

const CITIES = [
  ...CITY_COSTS.map((c) => ({
    slug: c.slug,
    name: c.name,
    rentSharedLow: c.rentSharedLow,
    rentSharedHigh: c.rentSharedHigh,
    rentStudioLow: c.rentStudioLow,
    rentStudioHigh: c.rentStudioHigh,
    food: c.food,
    transport: c.transport,
    utilities: c.utilities,
    phoneInternet: c.phoneInternet,
    entertainment: c.entertainment,
  })),
  REGIONAL,
];

const YEARS = [1, 1.5, 2, 3, 4];

const selectCls =
  "w-full rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-ink outline-none focus:border-status-open/50";
const labelCls =
  "font-body text-xs font-semibold tracking-wide text-slate uppercase";

export function CostCalculator({
  universities,
}: {
  universities: CalcUniversity[];
}) {
  const withTuition = universities.filter((u) => u.minTuition != null);

  const [uniSlug, setUniSlug] = useState("");
  const [tuition, setTuition] = useState(38_000);
  const [wholeTuition, setWholeTuition] = useState("");
  const [citySlug, setCitySlug] = useState("melbourne");
  const [accom, setAccom] = useState<AccomKey>("shared");
  const [years, setYears] = useState(2);
  const [visaFee, setVisaFee] = useState(STANDARD_OFFSHORE_VISA_FEE);
  const [evidenceTravel, setEvidenceTravel] = useState(2000);
  const [region, setRegion] = useState("south_asia");

  const city = CITIES.find((c) => c.slug === citySlug) ?? CITIES[0];

  // Report the first field change only, so the event counts real engagement
  // rather than every keystroke.
  const usedRef = useRef(false);
  const markUsed = () => {
    if (usedRef.current) return;
    usedRef.current = true;
    trackEvent("calculator_used", { calculator: "cost" });
  };

  function onUniChange(slug: string) {
    setUniSlug(slug);
    setWholeTuition("");
    const u = withTuition.find((x) => x.slug === slug);
    if (u?.minTuition != null) setTuition(u.minTuition);
  }

  const result = useMemo(() => {
    // Weekly rent midpoint for the chosen accommodation.
    let weeklyRent: number;
    if (accom === "studio") {
      weeklyRent = (city.rentStudioLow + city.rentStudioHigh) / 2;
    } else if (accom === "oncampus") {
      weeklyRent =
        (city.rentSharedHigh + (city.rentStudioLow + city.rentStudioHigh) / 2) / 2;
    } else {
      weeklyRent = (city.rentSharedLow + city.rentSharedHigh) / 2;
    }

    const weeklyLiving =
      weeklyRent +
      city.food +
      city.transport +
      city.utilities +
      city.phoneInternet +
      city.entertainment;
    const annualLiving = Math.round(weeklyLiving * 52);

    const oshcAnnual = OSHC_SINGLE;
    const flights = FLIGHTS[region]?.cost ?? FLIGHTS.other.cost;

    const oneOff = Math.round(visaFee) + flights + SETUP_ONE_OFF;

    const yearOne =
      Math.round(tuition) + annualLiving + oshcAnnual + oneOff;
    const studyTuition = calculateStudyTuition(tuition, years, wholeTuition);
    const fullDegree = studyTuition.total == null ? null :
      studyTuition.total +
      Math.round(annualLiving * years) +
      Math.round(oshcAnnual * years) +
      oneOff;

    // Illustrative full-year, solo funds-method example, before any payments.
    const evidence = FINANCIAL_CAPACITY_12MO + Math.round(tuition) + Math.round(evidenceTravel);

    return {
      weeklyRent: Math.round(weeklyRent),
      annualLiving,
      monthlyLiving: Math.round(annualLiving / 12),
      oshcAnnual,
      flights,
      oneOff,
      yearOne,
      fullDegree,
      studyTuition,
      evidence,
      tuition: Math.round(tuition),
    };
  }, [tuition, wholeTuition, city, accom, years, visaFee, evidenceTravel, region]);

  return (
    <div className="flex flex-col gap-6" onChangeCapture={markUsed}>
      <div className="grid items-start gap-4 lg:grid-cols-[1.15fr_1fr]">
        <section aria-label="Live budget totals" className="sticky top-0 z-10 rounded-xl border border-line bg-paper p-3 shadow-sm lg:col-start-2 lg:row-start-1 lg:top-6 sm:p-4">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate"><span className="h-2 w-2 rounded-full bg-status-open" /> Live estimate · one student</p>
          <div className="grid grid-cols-2 divide-x divide-line" aria-live="polite" aria-atomic="true">
            <div className="pr-2">
              <p className="text-xs font-medium text-slate">First-year total</p>
              <p className="mt-1 break-words font-display text-xl font-semibold text-ink sm:text-2xl">{formatCurrency(result.yearOne, "AUD")}</p>
            </div>
            <div className="pl-3">
              <p className="text-xs font-medium text-slate">Whole degree ({years}y)</p>
              <p className="mt-1 break-words font-display text-xl font-semibold text-ink sm:text-2xl">{result.fullDegree == null ? "Check tuition" : formatCurrency(result.fullDegree, "AUD")}</p>
            </div>
          </div>
          <p className="mt-2 text-xs text-slate">Estimated in AUD, before fee increases. {result.studyTuition.usedPublishedTotal ? "Uses your entered whole-course tuition." : result.studyTuition.total == null ? "Correct the whole-course amount below." : "Assumes the same tuition each year."} <a href="#cost-breakdown" className="font-medium text-brand underline">View breakdown ↓</a></p>
        </section>
      <div className="grid gap-3 rounded-xl border border-line bg-mist/50 p-4 sm:grid-cols-2 lg:col-start-1 lg:row-start-1">
        <h2 className="text-base font-semibold text-ink sm:col-span-2">Your study plan</h2>
        <label className="flex flex-col gap-1">
          <span className={labelCls}>University (optional)</span>
          <select
            value={uniSlug}
            onChange={(e) => onUniChange(e.target.value)}
            className={selectCls}
          >
            <option value="">Enter tuition myself</option>
            {withTuition.map((u) => (
              <option key={u.slug} value={u.slug}>
                {u.name}
              </option>
            ))}
          </select>
          {uniSlug && <span className="text-xs text-slate">Lowest listed tuition, not a course quote. Edit the fee for your exact course.</span>}
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>First-year tuition (A$)</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={Math.round(tuition)}
            onChange={(e) => {
              setUniSlug("");
              setTuition(Math.max(0, Number(e.target.value) || 0));
            }}
            className={selectCls}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>City</span>
          <select
            value={citySlug}
            onChange={(e) => setCitySlug(e.target.value)}
            className={selectCls}
          >
            {CITIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Accommodation</span>
          <select
            value={accom}
            onChange={(e) => setAccom(e.target.value as AccomKey)}
            className={selectCls}
          >
            {ACCOM.map((a) => (
              <option key={a.key} value={a.key}>
                {a.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Course length</span>
          <select
            value={years}
            onChange={(e) => {
              setYears(Number(e.target.value));
              setWholeTuition("");
            }}
            className={selectCls}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y} {y === 1 ? "year" : "years"}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={labelCls}>Flying from</span>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className={selectCls}
          >
            {Object.entries(FLIGHTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>

        {years > 1 && (
          <details className="rounded-lg border border-line bg-paper p-3 sm:col-span-2">
            <summary className="cursor-pointer text-sm font-semibold text-ink">Different tuition in later years? <span className="font-normal text-slate">(optional)</span></summary>
            <label className="mt-3 flex flex-col gap-1">
              <span className={labelCls}>Whole-course tuition (A$)</span>
              <input type="number" min={tuition} step="any" value={wholeTuition} placeholder="Enter provider's published total" onChange={(e) => setWholeTuition(e.target.value)} className={selectCls} aria-invalid={result.studyTuition.total == null} aria-describedby="whole-tuition-note" />
            </label>
            <p id="whole-tuition-note" className="mt-2 text-xs text-slate">Useful for packaged pathways and reduced placement fees. Leave blank to repeat the first-year fee for each year. First-year and visa funds estimates still use the first-year tuition.</p>
            {result.studyTuition.total == null && <p role="alert" className="mt-2 text-xs font-medium text-ink">Enter a valid total at least as large as the first-year tuition.</p>}
          </details>
        )}
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={labelCls}>Visa charge allowance (A$)</span>
          <input type="number" min={0} step={50} value={visaFee} onChange={(e) => setVisaFee(Math.max(0, Number(e.target.value) || 0))} className={selectCls} />
          <span className="text-xs text-slate">Default: ordinary offshore charge, checked 24 Dec 2026. Concessions and eligible onshore applications differ. <a href={FEES_URL} className="text-brand underline">Check official fees ↗</a></span>
        </label>
        <p className="text-xs leading-relaxed text-slate sm:col-span-2">For one student only. From 2 October 2026, only applicants meeting an exemption can include eligible family members. <a href={FAMILY_URL} className="text-brand underline">Check family rules ↗</a></p>
      </div>
      </div>

      <div id="cost-breakdown" className="scroll-mt-28">
        <h2 className="mb-3 font-display text-lg font-semibold text-ink">
          First-year breakdown
        </h2>
        <dl className="overflow-hidden rounded-xl border border-line">
          {[
            ["Tuition", result.tuition],
            [
              `Living costs (${city.name}, ${ACCOM.find((a) => a.key === accom)?.label.toLowerCase()})`,
              result.annualLiving,
            ],
            ["Health cover (OSHC, single)", result.oshcAnnual],
            ["Student visa charge allowance", Math.round(visaFee)],
            ["Flights", result.flights],
            ["Initial setup allowance", SETUP_ONE_OFF],
          ].map(([label, value], i, arr) => (
            <div
              key={label as string}
              className="flex items-center justify-between gap-4 px-4 py-3 font-body text-sm odd:bg-mist/50"
              style={{
                borderBottomWidth: i < arr.length - 1 ? 1 : 0,
                borderBottomColor: "color-mix(in srgb, var(--color-ink) 10%, transparent)",
              }}
            >
              <dt className="text-slate">{label}</dt>
              <dd className="font-utility text-ink">
                {formatCurrency(value as number, "AUD")}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 font-body text-xs text-slate">
          That works out to about {formatCurrency(result.monthlyLiving, "AUD")} a
          month for living costs, and roughly {formatCurrency(result.weeklyRent, "AUD")}{" "}
          a week for rent.
        </p>
      </div>

      <div className="rounded-2xl border border-status-pending/30 bg-status-pending/5 p-5">
        <h2 className="font-body text-base font-semibold text-ink">Visa funds example (not the study budget)</h2>
        <p className="mt-2 font-display text-2xl font-semibold text-ink" aria-live="polite">{formatCurrency(result.evidence, "AUD")}</p>
        <p className="mt-1 text-sm leading-relaxed text-slate">Illustrative funds-based calculation for one student staying at least 12 months: annual living amount {formatCurrency(FINANCIAL_CAPACITY_12MO, "AUD")} plus 12 months of tuition before any payments and a travel allowance. Other evidence methods exist; actual requirements depend on your case.</p>
        <label className="mt-3 block max-w-xs text-sm font-medium text-ink">Travel allowance for visa evidence (A$)
          <input type="number" min={0} step={100} value={evidenceTravel} onChange={(e) => setEvidenceTravel(Math.max(0, Number(e.target.value) || 0))} className={`mt-1 ${selectCls}`} />
        </label>
        <p className="mt-2 text-xs text-slate">Default A$2,000 is an example. Travel amounts vary by location and previous tuition payments may change the calculation. <a href={STUDENT_URL} className="text-brand underline">Official evidence guidance ↗</a> · <a href="https://www.legislation.gov.au/F2019L01366/latest/details" className="text-brand underline">Financial capacity instrument ↗</a> · <Link href="/visas/student-500" className="text-brand underline">Student visa guide</Link>.</p>
      </div>

      <p className="font-body text-xs text-slate">
        Estimates only, in Australian dollars. Rent is the big variable and the
        figure here is a midpoint of published ranges. Tuition varies by course,
        OSHC and airfares by provider and season, and the visa fee and living-cost
        minimum are set by the Australian Government and change. Price your actual
        course and get quotes before you commit. University application fees, medical checks, deposits and other course-specific expenses may need separate allowances.
      </p>
    </div>
  );
}
