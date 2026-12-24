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
    <div className="flex flex-col gap-4 border-l-2 border-line pl-4">
      {admission && (
        <p className="font-body text-base leading-relaxed text-ink">{admission}</p>
      )}
      {english && (
        <div className="space-y-1">
          <h3 className="font-body text-sm font-semibold text-ink">Course English requirements</h3>
          <p className="font-body text-sm leading-relaxed text-slate whitespace-pre-line">{english}</p>
        </div>
      )}
    </div>
  );
}
