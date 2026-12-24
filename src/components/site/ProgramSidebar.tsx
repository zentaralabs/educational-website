"use client";

import type { ReactNode } from "react";
import { formatCurrency, formatEnglishScore } from "@/lib/format";
import { useStudentType } from "@/lib/student-type";
import { CoinIcon, GlobeIcon } from "@/components/site/icons";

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
  tuitionDomestic,
  tuitionDomesticIsCsp,
  tuitionDomesticFromUniversity = false,
  tuitionInternationalFromUniversity = false,
  hasCourseEnglishNote = false,
  tuitionInternational,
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
  tuitionDomestic: number | null;
  tuitionDomesticIsCsp: boolean | null;
  tuitionDomesticFromUniversity?: boolean;
  tuitionInternationalFromUniversity?: boolean;
  hasCourseEnglishNote?: boolean;
  tuitionInternational: number | null;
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
  const fallback = resolved === "domestic" ? tuitionInternational : tuitionDomestic;
  const tuitionAmount = primary ?? fallback;
  const usedFallback = primary === null && fallback !== null;
  const showingDomestic = tuitionAmount != null && (resolved === "domestic" ? !usedFallback : usedFallback);
  const tuitionFromUniversity = (showingDomestic ? tuitionDomesticFromUniversity : tuitionInternationalFromUniversity);
  const tuitionLabel = `Tuition (${usedFallback ? (resolved === "domestic" ? "international" : "domestic") : resolved})`;

  const ieltsSummary = showEnglish
    ? formatEnglishScore(ieltsOverall, ieltsListening, ieltsReading, ieltsWriting, ieltsSpeaking)
    : null;
  const pteSummary = showEnglish
    ? formatEnglishScore(pteOverall, pteListening, pteReading, pteWriting, pteSpeaking)
    : null;

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <Widget title="Fees & duration" icon={<CoinIcon className="h-3.5 w-3.5" />}>
          <Row label="Duration" value={durationYears ? `${durationYears} yr` : null} />
          <Row label={tuitionLabel} value={formatCurrency(tuitionAmount, currency)} />
          <Row label="Application fee" value={formatCurrency(applicationFee, currency)} />
          {durationYears == null && tuitionAmount == null && applicationFee == null && (
            <p className="font-body text-sm text-slate">Fee and duration are not listed here. Check the provider directly.</p>
          )}
        </Widget>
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
