// Retired 2026-12-24: subject-level occupation seeding created unsupported
// migration recommendations. Do not recreate these associations automatically.
// Future links require program-specific evidence, not a subject classification.
// The previous implementation remains available in Git history for audit.
console.error("Occupation seeder retired. No database changes made. Use program-specific reviewed mappings.");
process.exitCode = 1;
