// Treat a missing fee-range field in a legacy snapshot as unknown, not as an
// instruction to erase an existing range. Compare dates, not time-of-day.
const dateOnly = (value) => value == null ? null : String(value).slice(0, 10);

export function canApplyProgramSnapshot(current, incoming, allowVerifiedOverwrite = false) {
  if (current.tuition_international_max != null && !Object.hasOwn(incoming, "tuition_international_max")) return false;
  const liveDate = dateOnly(current.last_verified_at);
  const backupDate = dateOnly(incoming.last_verified_at);
  return allowVerifiedOverwrite || liveDate == null || (backupDate != null && backupDate > liveDate);
}

// Repeat conditions at the write itself in case a record is updated between
// the preflight SELECT and the UPSERT. Only fixed SQL fragments are returned.
export function importUpdateCondition(incoming, allowVerifiedOverwrite = false) {
  const range = Object.hasOwn(incoming, "tuition_international_max")
    ? "true" : "programs.tuition_international_max is null";
  const freshness = allowVerifiedOverwrite ? "true"
    : "(programs.last_verified_at is null or (excluded.last_verified_at is not null and excluded.last_verified_at > programs.last_verified_at))";
  return `${range} and ${freshness}`;
}
