import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

type Row = Record<string, unknown>;
type ProgramEvent = {
  type: string;
  schema: string;
  record: Row | null;
  old_record: Row | null;
};
type IndexableProgram = {
  id: string;
  slug: string;
  university_id: string;
  updated_at: string | null;
  university: { slug: string } | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Verification dates and updated_at alone should never trigger a crawl.
const CONTENT_FIELDS = [
  "name", "slug", "university_id", "status", "subject_id", "degree_level_id",
  "duration_years", "tuition_international", "tuition_international_max",
  "tuition_domestic", "tuition_domestic_is_csp", "currency", "application_url",
  "description", "curriculum", "admission_requirements", "english_requirements",
  "ielts_overall", "ielts_listening", "ielts_reading", "ielts_writing", "ielts_speaking",
  "pte_overall", "pte_listening", "pte_reading", "pte_writing", "pte_speaking",
  "intake_dates", "source_url", "cricos_code", "seo_noindex", "has_own_page",
  "content_indexable",
] as const;

export function isMeaningfulProgramChange(event: ProgramEvent): boolean {
  const row = event.record;
  if (
    event.schema !== "public" || !row || row.status !== "published" ||
    typeof row.id !== "string" || !UUID.test(row.id) ||
    typeof row.university_id !== "string" || !UUID.test(row.university_id) ||
    typeof row.slug !== "string" || !SLUG.test(row.slug) ||
    row.seo_noindex !== false || row.has_own_page !== true ||
    row.content_indexable !== true
  ) return false;

  if (event.type === "INSERT") return true;
  // A manual or incomplete revalidation request is not proof of a change.
  const old = event.old_record;
  if (event.type !== "UPDATE" || !old || old.id !== row.id) return false;
  return CONTENT_FIELDS.some((field) =>
    Object.hasOwn(row, field) && Object.hasOwn(old, field) &&
    !Object.is(row[field], old[field]),
  );
}

/** Resolve the actual public canonical identity using a small uncached lookup.
 * The public RLS client supplies no administrative access. Both sitemap
 * eligibility and the detail route's standalone-page requirement must hold.
 */
export async function lookupIndexableProgram(id: string): Promise<IndexableProgram | null> {
  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    },
  );
  const { data, error } = await supabase.from("programs")
    .select("id, slug, university_id, updated_at, university:universities!inner(slug, status, country:countries!inner(is_launched))")
    .eq("id", id)
    .eq("status", "published")
    .eq("seo_noindex", false)
    .eq("content_indexable", true)
    .eq("has_own_page", true)
    .eq("university.status", "published")
    .eq("university.country.is_launched", true)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as IndexableProgram | null;
}

export async function programIndexNowPaths(
  event: ProgramEvent,
  lookup: (id: string) => Promise<IndexableProgram | null> = lookupIndexableProgram,
): Promise<string[]> {
  if (!isMeaningfulProgramChange(event)) return [];
  const row = event.record!;
  try {
    const current = await lookup(row.id as string);
    if (!current || current.id !== row.id || current.slug !== row.slug ||
      current.university_id !== row.university_id ||
      !current.university?.slug || !SLUG.test(current.university.slug) ||
      !current.updated_at || typeof row.updated_at !== "string" ||
      Date.parse(current.updated_at) !== Date.parse(row.updated_at)) return [];
    return [`/universities/${current.university.slug}/programs/${current.slug}`];
  } catch {
    // A notification lookup must never fail the successful revalidation.
    return [];
  }
}
