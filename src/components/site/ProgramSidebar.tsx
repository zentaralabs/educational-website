"use client";

import type { ReactNode } from "react";
import { formatCurrency, formatEnglishScore, formatTuitionRange } from "@/lib/format";
import { useStudentType } from "@/lib/student-type";
import { GlobeIcon } from "@/components/site/icons";

function Widget({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 border-t-2 border-ink pt-3 pb-2">
      <div className="mb-2 flex items-center gap-2">
        <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center text-status-open">
          {icon}
        </span>
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-slate">{title}</p>
      </div>
      <div className="flex flex-col divide-y divide-ink/10">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
      <span className="font-body text-xs text-slate">{label}</span>
      <span className="min-w-0 font-utility text-sm font-semibold text-ink [overflow-wrap:anywhere]">{value}</span>
    </div>
  );
}

/**
 * Sidebar widget cards next to the program overview — cost/duration and
 * English test scores (hidden for domestic visitors) grouped into two
 * bordered boxes rather than one card per fact, so related numbers read
 * together instead of as a stack of near-identical small boxes.
 */
export function ProgramSidebar({
  durationYears,
  intakeDates = null,
  tuitionDomestic,
  tuitionDomesticIsCsp,
  tuitionDomesticFromUniversity = false,
  tuitionInternationalFromUniversity = false,
  internationalEntryUnverified = false,
  hasCourseEnglishNote = false,
  tuitionInternational,
  tuitionInternationalMax = null,
  applicationFee,
  currency,
  ieltsOverall,
  ieltsListening,
  ieltsReading,
  ieltsWriting,
  ieltsSpeaking,
  pteOverall,
  pteListening,
  pteReading,
  pteWriting,
  pteSpeaking,
}: {
  durationYears: number | null;
  intakeDates?: string | null;
  tuitionDomestic: number | null;
  tuitionDomesticIsCsp: boolean | null;
  tuitionDomesticFromUniversity?: boolean;
  tuitionInternationalFromUniversity?: boolean;
  internationalEntryUnverified?: boolean;
  hasCourseEnglishNote?: boolean;
  tuitionInternational: number | null;
  tuitionInternationalMax?: number | null;
  applicationFee: number | null;
  currency: string;
  ieltsOverall: number | null;
  ieltsListening: number | null;
  ieltsReading: number | null;
  ieltsWriting: number | null;
  ieltsSpeaking: number | null;
  pteOverall: number | null;
  pteListening: number | null;
  pteReading: number | null;
  pteWriting: number | null;
  pteSpeaking: number | null;
}) {
  const { resolved } = useStudentType();
  const showEnglish = resolved !== "domestic";

  const primary = resolved === "domestic" ? tuitionDomestic : tuitionInternational;
  // A whole-program fee for a course shorter than one year is not an
  // annual fee. Do not substitute the university-wide annual guide when
  // there is no comparable course-specific annual amount.
  const showingDomestic = resolved === "domestic";
  const tuitionFromUniversity = showingDomestic ? tuitionDomesticFromUniversity : tuitionInternationalFromUniversity;
  const shortCourse = durationYears != null && durationYears > 0 && durationYears < 1;
  const suppressUniversityFee = shortCourse && tuitionFromUniversity;
  const internationalNeedsCheck = !showingDomestic && internationalEntryUnverified;
  const tuitionAmount = suppressUniversityFee || internationalNeedsCheck ? null : primary;
  const rangeMax = !showingDomestic && !tuitionFromUniversity ? tuitionInternationalMax : null;
  const isRange = tuitionAmount != null && rangeMax != null && rangeMax > tuitionAmount;
  const tuitionLabel = internationalNeedsCheck || suppressUniversityFee ? "Course tuition" : tuitionFromUniversity ? "University fee guide" : isRange ? "Indicative annual tuition range" : `Listed ${resolved} tuition`;

  const ieltsSummary = showEnglish
    ? formatEnglishScore(ieltsOverall, ieltsListening, ieltsReading, ieltsWriting, ieltsSpeaking)
    : null;
  const pteSummary = showEnglish
    ? formatEnglishScore(pteOverall, pteListening, pteReading, pteWriting, pteSpeaking)
    : null;

  return (
    <div className="space-y-4">
      {internationalNeedsCheck && (
        <div className="rounded-lg border border-line bg-paper px-3 py-3 text-sm text-ink">
          <p className="font-semibold">International entry not confirmed</p>
          <p className="mt-1 text-xs leading-relaxed text-slate">We have not verified a course-specific international fee or recognizable CRICOS number. Confirm this course is available for your student visa and intake with the provider before applying.</p>
        </div>
      )}
      <dl className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="min-w-0 rounded-lg border border-line bg-paper p-3">
          <dt className="text-xs font-semibold text-slate">{tuitionLabel}</dt>
          <dd className="mt-1 break-words font-utility text-lg font-semibold text-status-open sm:text-xl">{formatTuitionRange(tuitionAmount, rangeMax, currency) ?? "Check provider"}</dd>
          {tuitionAmount != null && <p className="mt-1 text-xs text-slate">{isRange ? "Actual fees depend on subject choices" : "Per year · confirm current fee"}</p>}
          {shortCourse && tuitionAmount == null && !internationalNeedsCheck && <p className="mt-1 text-xs text-slate">Check the program details for whole-course fees.</p>}
        </div>
        <div className="min-w-0 rounded-lg border border-line bg-paper p-3">
          <dt className="text-xs font-semibold text-slate">Duration</dt>
          <dd className="mt-1 break-words font-utility text-lg font-semibold text-ink sm:text-xl">{durationYears ? `${durationYears} yr` : "Check provider"}</dd>
          <p className="mt-1 text-xs text-slate">Standard listed duration</p>
        </div>
        <div className="min-w-0 rounded-lg border border-line bg-paper p-3">
          <dt className="text-xs font-semibold text-slate">Listed intake</dt>
          <dd className="mt-1 break-words font-body text-sm font-semibold text-ink">{intakeDates?.trim() || "Check course availability"}</dd>
          <p className="mt-1 text-xs text-slate">{internationalNeedsCheck ? "International intake not confirmed" : "Not an application deadline"}</p>
        </div>
        <div className="min-w-0 rounded-lg border border-line bg-paper p-3">
          <dt className="text-xs font-semibold text-slate">Provider application fee</dt>
          <dd className="mt-1 break-words font-utility text-lg font-semibold text-ink">{formatCurrency(applicationFee, currency) ?? "Check provider"}</dd>
          <p className="mt-1 text-xs text-slate">Check course and exemptions</p>
        </div>
      </dl>
      <div className="flex flex-col gap-2">
        {tuitionAmount != null && tuitionFromUniversity && (
          <p className="px-1 font-body text-xs text-slate">
            University-level tuition guide, not a confirmed fee for this course. Check the provider.
          </p>
        )}
        {showingDomestic && tuitionDomesticIsCsp && (
          <p className="px-1 font-body text-xs text-slate">
            Commonwealth Supported Place rate: limited, not guaranteed. Full domestic fee otherwise.
          </p>
        )}
      </div>
      {showEnglish && (
        <Widget title="Course English requirements" icon={<GlobeIcon className="h-3.5 w-3.5" />}>
          <Row label="IELTS" value={ieltsSummary} />
          <Row label="PTE" value={pteSummary} />
          {(!ieltsSummary || !pteSummary) && (
            <p className="py-2 font-body text-xs text-slate">
              {!ieltsSummary && !pteSummary
                ? "Course-specific numeric scores are not listed here."
                : "The course-specific score for the other test is not listed here."}
              {" "}Check the provider; missing scores do not mean the test is waived.
            </p>
          )}
          {hasCourseEnglishNote && (
            <p className="py-2 font-body text-xs text-slate">
              <a href="#admissions" className="font-medium text-ink underline underline-offset-2">
                Read the course English requirements
              </a>
              {" "}for test dates, alternatives and conditions.
            </p>
          )}
        </Widget>
      )}
    </div>
  );
}
