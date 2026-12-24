import { ReadableCourseText } from "@/features/universities/ProgramOverview";

/**
 * The stored course note can contain stricter requirements, exceptions,
 * date limits, or context not captured by numeric IELTS/PTE fields.
 * Show it regardless of whether a score is present, including for domestic
 * visitors who may still need to satisfy course-specific English conditions.
 */
export function ProgramAdmissionsBlock({
  admissionRequirements,
  englishRequirements,
}: {
  admissionRequirements: string | null;
  englishRequirements: string | null;
}) {
  const admission = admissionRequirements?.trim();
  const english = englishRequirements?.trim();
  if (!admission && !english) return null;

  return (
    <div className="space-y-4">
      {admission && (
        <div className="rounded-xl border border-line bg-paper p-4 sm:p-5">
          <h3 className="mb-3 font-body text-sm font-semibold text-status-open">Entry requirements</h3>
          <ReadableCourseText text={admission} bullets />
        </div>
      )}
      {english && (
        <div className="space-y-3 rounded-xl border border-line bg-mist/40 p-4 sm:p-5">
          <h3 className="font-body text-sm font-semibold text-ink">Course English requirements</h3>
          <ReadableCourseText text={english} small />
        </div>
      )}
    </div>
  );
}
