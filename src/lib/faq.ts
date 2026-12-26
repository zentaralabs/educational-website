import { GO8_SLUGS, isRegionalCity } from "@/lib/australia";
import { formatCurrency } from "@/lib/format";
import { SYDNEY_DEADLINE_SLUG, SYDNEY_FEE_ANSWER } from "@/features/universities/sydney-deadlines";
import { MELBOURNE_POLYTECHNIC_APPLICATION, MELBOURNE_POLYTECHNIC_APPLICATION_FAQ } from "@/features/universities/targeted-application-guidance";

export type FaqItem = { q: string; a: string };

/**
 * Some sourced fields (visa base_application_charge, processing_time) are
 * stored as full, independent sentences of their own — e.g. "From AUD 2,500
 * for the main applicant..., the Visa Pricing Estimator shows the exact
 * concession amount." Splicing one of those into `is ${value}.` produces two
 * bugs at once: a capitalized fragment sitting mid-sentence after "is", and a
 * doubled period when the value already ends with one. Introducing the value
 * with a colon (which can grammatically take a full capitalized sentence)
 * and normalizing its terminal punctuation with this helper fixes both.
 */
export function terminated(s: string): string {
  const trimmed = s.trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** schema.org FAQPage block for a set of FAQ items. */
export function faqJsonLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

// ---------------------------------------------------------------------------
// University FAQ — built entirely from the profile's own data so every one of
// the 56 pages gets an accurate, specific "people also ask" block with no
// hand-written content.
// ---------------------------------------------------------------------------

type UniFaqInput = {
  name: string;
  slug: string;
  city: string | null;
  application_fee: number | null;
  ielts_overall: number | string | null;
  pte_overall: number | string | null;
  apply_url: string | null;
  website_url: string | null;
  intakeTypes: string[]; // deadline_type names present, e.g. ["Semester 1", "Semester 2"]
  budgetLow: number | null;
  budgetHigh: number | null;
  minTuition: number | null;
  livingCost: number;
};

/**
 * RMIT's application fee is country-conditional (AU$100 for applicants from
 * a specific list of countries, including parts of India and Pakistan; free
 * otherwise) rather than a flat figure, so the `application_fee` column
 * (currently 0, meaning "free" for most applicants) can't represent it
 * alone. Sourced against RMIT's own country list, checked 2026-09-27:
 * https://www.rmit.edu.au/study-with-us/international-students/fees-for-international-students/countries-required-to-pay-an-application-fee
 * Re-check that page before reusing this note; the country list can change.
 */
export const RMIT_SLUG = "rmit-university";
export const RMIT_APPLICATION_FEE_NOTE =
  "RMIT does not charge most international applicants an application fee, but applicants from a specific list of countries, including parts of India and Pakistan, pay AU$100 per application. Check RMIT's current country list before you apply.";

export function universityFaq(u: UniFaqInput): FaqItem[] {
  const items: FaqItem[] = [];
  const cityShort = u.city?.split(",")[0] ?? "this location";

  if (u.slug === SYDNEY_DEADLINE_SLUG) {
    items.push({ q: `Does ${u.name} charge an application fee for international students?`, a: SYDNEY_FEE_ANSWER });
  } else if (u.slug === RMIT_SLUG) {
    items.push({
      q: `Does ${u.name} charge an application fee for international students?`,
      a: RMIT_APPLICATION_FEE_NOTE,
    });
  } else if (u.slug === MELBOURNE_POLYTECHNIC_APPLICATION.slug) {
    items.push({ q: `Does ${u.name} charge an application fee for international students?`, a: "Check Melbourne Polytechnic’s current international application instructions and ask your authorised education agent about any separate charges before applying." });
  } else if (u.application_fee != null) {
    items.push({
      q: `Does ${u.name} charge an application fee for international students?`,
      a:
        u.application_fee === 0
          ? `No. ${u.name} does not charge international students an application fee when you apply directly or through an authorised agent. Third-party application platforms may add their own service fee.`
          : `${u.name} lists an application fee of about ${formatCurrency(u.application_fee, "AUD")} for direct international applications. Several universities that charge a fee waive it for applications lodged through an authorised agent, so check before you pay.`,
    });
  }

  if (u.ielts_overall != null) {
    const score = Number(u.ielts_overall);
    const pte = u.pte_overall != null ? Number(u.pte_overall) : null;
    items.push({
      q: `What English test score do I need to get into ${u.name}?`,
      a: `The institutional minimum for undergraduate entry at ${u.name} is IELTS ${score} overall${
        pte != null ? `, or PTE Academic ${pte}` : ""
      }. This is a floor, not a guarantee: nursing programs usually need IELTS 7.0, teaching 7.5, and medicine, law, and business often 7.0. Postgraduate coursework is typically 6.5. Always check the score for your specific course.`,
    });
  }

  if (u.budgetLow != null && u.budgetHigh != null) {
    items.push({
      q: `How much does it cost to study at ${u.name} for a year?`,
      a: `As an international student, budget roughly ${formatCurrency(u.budgetLow, "AUD")} to ${formatCurrency(u.budgetHigh, "AUD")} for your first year. That is tuition${u.minTuition != null ? ` from about ${formatCurrency(u.minTuition, "AUD")}` : ""}, around ${formatCurrency(u.livingCost, "AUD")} in living costs for ${cityShort}, plus roughly ${formatCurrency(4000, "AUD")} in one-off setup costs. Tuition varies widely by course.`,
    });
  }

  items.push({
    q: `Is ${u.name} a Group of Eight university?`,
    a: GO8_SLUGS.has(u.slug)
      ? `Yes. ${u.name} is one of the eight members of the Group of Eight, Australia's research-intensive university alliance. That means higher rankings and research funding, and also the most selective admissions and the highest tuition band.`
      : `No. ${u.name} is not a member of the Group of Eight (Australia's eight research-intensive universities: ANU, Melbourne, Sydney, UNSW, Queensland, Monash, Western Australia, and Adelaide). Many fields are taught just as well outside the Go8 for lower fees.`,
  });

  if (u.intakeTypes.length > 0) {
    const hasTri = u.intakeTypes.some((t) => t.startsWith("Trimester"));
    items.push({
      q: `When can I start studying at ${u.name}?`,
      a: u.slug === SYDNEY_DEADLINE_SLUG
        ? "Sydney’s standard 2027 teaching start dates are 22 February and 2 August. General international coursework applications close 1 December 2026 and 29 May 2027 respectively, but some degrees have separate deadlines and not all offer mid-year entry."
        : hasTri
        ? `${u.name} runs three intakes a year rather than the usual two, so you can start sooner and, on an accelerated calendar, finish faster. Recommended international application dates fall a few months before each intake.`
        : `${u.name} has two main intakes a year: Semester 1, starting in February or March, and Semester 2, starting in July. The recommended time to apply is about three to four months before the intake, and postgraduate and competitive courses close earlier.`,
    });
  }

  if (u.city) {
    items.push({
      q: `Is ${u.name} in a regional area for skilled migration?`,
      a: isRegionalCity(u.city)
        ? `Our listed location suggests ${cityShort} is regional. Check your actual campus postcode. Under the current rules, eligible applicants who satisfy Australian study and regional residence requirements may claim 5 regional study points; subclass 491 has separate nomination or sponsorship and visa requirements. A new skilled points test begins on 1 July 2027.`
        : `Our listed location does not confirm regional eligibility. Check your actual campus postcode, study mode and residence requirements against Home Affairs before relying on regional study points.`,
    });
  }

  const applyLink = u.apply_url ?? u.website_url;
  items.push({
    q: `How do I apply to ${u.name} as an international student?`,
    a: u.slug === MELBOURNE_POLYTECHNIC_APPLICATION.slug ? MELBOURNE_POLYTECHNIC_APPLICATION_FAQ : `Choose your course and confirm it is open to international students for your intake, check the entry requirements and English score, then apply online${applyLink ? " through the university's admissions portal" : ""} or through an authorised agent in your country. After an offer you accept, pay the deposit, receive a Confirmation of Enrolment, and use it to apply for a Student visa (subclass 500).`,
  });

  return items;
}

// ---------------------------------------------------------------------------
// Visa FAQ
// ---------------------------------------------------------------------------

type VisaFaqInput = {
  name: string;
  code: string;
  category: string;
  base_application_charge: string | null;
  processing_time: string | null;
  age_limit: string | null;
  leads_to_pr: boolean;
  pr_pathway: string | null;
  is_points_tested: boolean;
  min_points: number | null;
  stay_period: string | null;
};

export function visaFaq(v: VisaFaqInput): FaqItem[] {
  // Every answer below assumes a substantive visa you apply for on its own
  // merits: that including family costs extra, that a skills assessment might
  // be involved, that "moving onto a skilled visa afterward" is the next step.
  // None of that holds for a bridging visa, which is granted alongside another
  // application and spans several subclass numbers, so "the subclass
  // 010/020/030 visa" is not a phrase anyone says. Those pages carry their own
  // question-headed sections in `content`, which extractFaqItems picks up.
  if (v.category === "bridging") return [];

  const items: FaqItem[] = [];
  const label = `${v.name} (subclass ${v.code})`;

  if (v.base_application_charge) {
    items.push({
      q: `How much does the subclass ${v.code} visa cost?`,
      a: `Base application charge for the ${label}: ${terminated(v.base_application_charge)} Check the current visa pricing estimator for any separate charges, concessions or ancillary costs applicable to your circumstances.`,
    });
  }
  if (v.processing_time) {
    items.push({
      q: `How long does the subclass ${v.code} visa take to process?`,
      a: `Typical processing time for the ${label}: ${terminated(v.processing_time)} Actual processing times vary with the visa stream, completeness, current priorities and individual circumstances.`,
    });
  }
  items.push({
    q: `Does the subclass ${v.code} visa lead to permanent residence?`,
    a: v.leads_to_pr
      ? v.pr_pathway ?? `Yes. The ${label} is a permanent visa or a direct pathway to one.`
      : `No direct permanent residence entitlement. ${v.pr_pathway ?? `The ${label} is temporary; any future permanent visa requires a separate eligible application.`}`,
  });
  if (v.age_limit) {
    items.push({
      q: `What is the age limit for the subclass ${v.code} visa?`,
      a: `${terminated(v.age_limit)} Check the official age criteria and relevant assessment date for this visa.`,
    });
  }
  if (v.is_points_tested) {
    items.push({
      q: `How many points do I need for the subclass ${v.code} visa?`,
      a: `The current federal minimum is 65 points; an invitation is not guaranteed. Check your occupation, nomination or sponsorship criteria where applicable, and published results. New federal points rules begin on 1 July 2027; use the current calculator and official transition guidance.`,
    });
  }
  if (v.stay_period) {
    items.push({
      q: `How long can I stay on the subclass ${v.code} visa?`,
      // A bare "Permanent." or "Up to 2 years." is too thin to quote on its own
      // (and `terminated` stops a source value that already ends in a period
      // from doubling it), so frame it as a full answer.
      a: `Stay period for the ${label}: ${terminated(v.stay_period)} The exact period and any conditions are set on your grant notice, so confirm yours on the Department of Home Affairs website or in VEVO before you plan travel, study or work around it.`,
    });
  }
  return items;
}

// ---------------------------------------------------------------------------
// Scholarship FAQ
// ---------------------------------------------------------------------------

type SchFaqInput = {
  name: string;
  amount: string | null;
  separate_application: boolean | null;
  study_level: string | null;
  deadline_date: string | null;
};

// Eligibility is deliberately not repeated here: the scholarship page
// already shows it as its own section.
export function scholarshipFaq(s: SchFaqInput): FaqItem[] {
  const items: FaqItem[] = [];
  if (s.amount) {
    items.push({
      q: `How much is the ${s.name} worth?`,
      a: `${s.amount}. Amounts and eligibility bands are reviewed every year, so confirm the current value on the official scholarship page before you rely on it.`,
    });
  }
  if (s.separate_application != null) {
    items.push({
      q: `Do I need a separate application for the ${s.name}?`,
      a: s.separate_application
        ? `Yes. The ${s.name} needs its own application, usually after you have an offer of admission, and sometimes a written statement or interview.`
        : `No. The ${s.name} is applied automatically based on the academic merit of your admission application. There is no separate form.`,
    });
  }
  if (s.study_level && s.study_level !== "Any") {
    items.push({
      q: `Is the ${s.name} for undergraduate or postgraduate study?`,
      a: `The ${s.name} is for ${s.study_level.toLowerCase()} study.`,
    });
  }
  if (s.deadline_date) {
    items.push({
      q: `When is the deadline for the ${s.name}?`,
      a:
        s.deadline_date < new Date().toISOString().slice(0, 10)
          ? `The most recent recorded round closed on ${new Date(s.deadline_date).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}. Deadlines change each intake, so check the official page for the next round.`
          : `The recorded deadline is ${new Date(s.deadline_date).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}. Deadlines change each intake, so confirm on the official page.`,
    });
  }
  return items;
}
