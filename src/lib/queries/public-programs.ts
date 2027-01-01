import { isAibUndergraduate } from "@/lib/aib-online";
import { standaloneUnconfirmed } from "@/lib/course-registration";
import { createPublicClient } from "@/lib/supabase/public";
import { isComparableCourseTitle, relatedTitlePrefix } from "@/features/universities/related-programs";

/**
 * Minimum "About this program" word count for any program page to be
 * indexed (since migration 0039; before that, curriculum pages were exempt).
 * Keep this in sync with the `content_indexable` generated column's threshold.
 */
export const PROGRAM_INDEX_MIN_WORDS = 85;
// Course detail data is comparatively stable. Admin publishes still invalidate
// the existing tags; a daily fallback bounds freshness if a webhook is absent.
// Keep this aligned with the course route's statically analyzable revalidate.
export const PROGRAM_DETAIL_REVALIDATE_SECONDS = 86400;

/**
 * Whether a program page carries enough of its own content to be worth
 * indexing (and listing in the sitemap). Every indexed page needs a real
 * sourced description of at least `PROGRAM_INDEX_MIN_WORDS` words, plus
 * either a parsed `curriculum` or a filled facts table (fees plus a duration
 * or English score). A curriculum alone no longer qualifies: a unit list
 * under a short description reads mostly as the shared program template.
 * Rows that fall short stay noindex (still live for users and internal links).
 * Mirrored in SQL by the `content_indexable` generated column (migration
 * 0023, re-cut by 0032 and 0039). See SEO_CHANGELOG.md 2026-10-08.
 */
export function isProgramIndexable(program: {
  seo_noindex?: boolean | null;
  description?: string | null;
  curriculum?: string | null;
  duration_years?: number | null;
  tuition_international?: number | null;
  tuition_domestic?: number | null;
  ielts_overall?: number | null;
}): boolean {
  // Manual per-row override (migration 0038). Wins over every content rule.
  if (program.seo_noindex) return false;
  const words = (program.description ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length < PROGRAM_INDEX_MIN_WORDS) return false;
  if (program.curriculum && program.curriculum.trim()) return true;
  const hasFees =
    program.tuition_international != null || program.tuition_domestic != null;
  const hasStructure =
    program.duration_years != null || program.ielts_overall != null;
  return hasFees && hasStructure;
}

export type PublicProgramRow = {
  id: string;
  slug: string;
  name: string;
  duration_years: number | null;
  tuition_international: number | null;
  tuition_international_max: number | null;
  tuition_domestic: number | null;
  tuition_domestic_is_csp: boolean | null;
  currency: string | null;
  application_url: string | null;
  admission_requirements: string | null;
  english_requirements: string | null;
  ielts_overall: number | null;
  ielts_listening: number | null;
  ielts_reading: number | null;
  ielts_writing: number | null;
  ielts_speaking: number | null;
  pte_overall: number | null;
  pte_listening: number | null;
  pte_reading: number | null;
  pte_writing: number | null;
  pte_speaking: number | null;
  last_verified_at: string | null;
  source_url: string | null;
  cricos_code: string | null;
  /** False for thin rows merged into the university's course list (migration
   * 0040): no page of their own, listed as a plain row, old URL redirects. */
  has_own_page: boolean;
  /** One or two sentences from the description, only for rows without a page of
   * their own (they are listed as plain rows and need to say what they are).
   * Computed server-side so full descriptions are never shipped to the client. */
  blurb: string | null;
  degree_level: { name: string } | null;
  subject: { slug: string; name: string } | null;
};

/** Only fields rendered/used by the university course-list client. Keep the
 * full detail type independent; admissions text and English subscores should
 * never be serialized merely to browse course names. */
export type PublicProgramListRow = Pick<PublicProgramRow,
  "id" | "slug" | "name" | "duration_years" | "tuition_international" |
  "tuition_international_max" | "currency" | "source_url" | "cricos_code" |
  "has_own_page" | "blurb" | "degree_level" | "subject"
>;

type UniversityProgramSummaryRow = PublicProgramListRow & Pick<PublicProgramRow, "ielts_overall">;

/** Explicit DTO boundary: IELTS is server-only for university deadline summaries. */
export function toPublicProgramListRow(row: UniversityProgramSummaryRow): PublicProgramListRow {
  return {
    id: row.id, slug: row.slug, name: row.name, duration_years: row.duration_years,
    tuition_international: row.tuition_international, tuition_international_max: row.tuition_international_max,
    currency: row.currency, source_url: row.source_url, cricos_code: row.cricos_code,
    has_own_page: row.has_own_page, blurb: row.blurb,
    degree_level: row.degree_level, subject: row.subject,
  };
}

/** First one or two sentences of a description, capped, for the course-list rows. */
export function makeBlurb(description: string | null | undefined, max = 220): string | null {
  const text = (description ?? "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  // Split after . ! ? only when followed by whitespace, so "4.0" or "A$1.5m" never ends a sentence.
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  let out = "";
  for (const s of sentences) {
    const next = (out ? out + " " : "") + s.trim();
    if (out && next.length > max) break;
    out = next;
    if (out.length >= 120) break;
  }
  if (out.length > max) out = out.slice(0, max).replace(/\s+\S*$/, "") + "...";
  return out || null;
}

export async function getPublishedProgramsForUniversity(
  universityId: string,
): Promise<UniversityProgramSummaryRow[]> {
  const supabase = createPublicClient(["programs:list"]);
  const { data, error } = await supabase
    .from("programs")
    .select(
      "id, slug, name, duration_years, tuition_international, tuition_international_max, currency, ielts_overall, source_url, cricos_code, has_own_page, description, degree_level:degree_levels(name), subject:subjects(slug, name)",
    )
    .eq("university_id", universityId)
    .eq("status", "published")
    .order("name");

  if (error) throw error;
  // Keep only a short blurb for merged rows; never ship full descriptions here.
  return ((data ?? []) as unknown as (UniversityProgramSummaryRow & { description: string | null })[]).map(
    ({ description, ...row }) => {
      const listRow = toPublicProgramListRow({
        ...row, blurb: row.has_own_page ? null : makeBlurb(description),
      });
      return standaloneUnconfirmed(row.id)
        ? {
            ...listRow,
            duration_years: null,
            tuition_international: null, tuition_international_max: null,
            ielts_overall: null, source_url: null, blurb: null,
          }
        : { ...listRow, ielts_overall: row.ielts_overall };
    },
  );
}

export type ProgramOccupation = {
  relevance: "primary" | "related";
  pathway_note: string | null;
  occupation: {
    slug: string;
    name: string;
    anzsco_code: string;
    summary: string | null;
    assessing_authority: string | null;
    visa_pathway_note: string | null;
    mltssl: boolean;
    stsol: boolean;
    rol: boolean;
    csol: boolean;
  } | null;
};

export type PublicProgramDetail = PublicProgramRow & {
  seo_noindex: boolean;
  intake_dates: string | null;
  description: string | null;
  curriculum: string | null;
  degree_level_id: number | null;
  university: {
    id: string;
    slug: string;
    name: string;
    status: string;
    city: string | null;
    apply_url: string | null;
    application_fee: number | null;
    tuition_international: number | null;
    tuition_domestic: number | null;
    tuition_domestic_is_csp: boolean | null;
    currency: string;
    ielts_overall: number | null;
    ielts_listening: number | null;
    ielts_reading: number | null;
    ielts_writing: number | null;
    ielts_speaking: number | null;
    pte_overall: number | null;
    pte_listening: number | null;
    pte_reading: number | null;
    pte_writing: number | null;
    pte_speaking: number | null;
    country: { code: string; name: string } | null;
  } | null;
};

const PROGRAM_DETAIL_SELECT = `id, slug, name, seo_noindex, intake_dates, description, curriculum, degree_level_id, duration_years, tuition_international, tuition_international_max, tuition_domestic, tuition_domestic_is_csp, currency, application_url, admission_requirements, english_requirements, ielts_overall, ielts_listening, ielts_reading, ielts_writing, ielts_speaking, pte_overall, pte_listening, pte_reading, pte_writing, pte_speaking, last_verified_at, source_url, cricos_code, has_own_page,
      degree_level:degree_levels(name), subject:subjects(slug, name),
      university:universities!inner(id, slug, name, status, city, apply_url, application_fee, tuition_international, tuition_domestic, tuition_domestic_is_csp, currency, ielts_overall, ielts_listening, ielts_reading, ielts_writing, ielts_speaking, pte_overall, pte_listening, pte_reading, pte_writing, pte_speaking, country:countries!inner(code, name, is_launched))`;

/**
 * Fetches a single published program by its slug + parent university slug,
 * along with the university's fallback fields (tuition/English scores) — a
 * program's own value wins when set, the university default fills in
 * otherwise, same pattern as ProgramsList's per-program fallback.
 */
export async function getPublishedProgramBySlug(
  universitySlug: string,
  programSlug: string,
): Promise<PublicProgramDetail | null> {
  const supabase = createPublicClient(["programs:list", `program:${programSlug}`, `university:${universitySlug}`, "universities:list"], PROGRAM_DETAIL_REVALIDATE_SECONDS);
  const { data, error } = await supabase
    .from("programs")
    .select(PROGRAM_DETAIL_SELECT)
    .eq("slug", programSlug)
    .eq("university.slug", universitySlug)
    .eq("status", "published")
    .eq("university.country.is_launched", true)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return data as unknown as PublicProgramDetail;
}

export type DiscontinuedProgram = {
  slug: string;
  name: string;
  cricos_code: string | null;
  discontinued_note: string | null;
  updated_at: string | null;
  degree_level_id: number | null;
  degree_level: { name: string } | null;
  subject: { slug: string; name: string } | null;
  university: { slug: string; name: string; city: string | null; apply_url: string | null } | null;
};

/**
 * An archived (no-longer-offered) program at a launched university, looked up
 * by slug + parent university slug. The program detail route falls back to
 * this when there's no published match, and renders a "no longer offered"
 * page (with same-subject alternatives) instead of a 404 — a dead end for a
 * visitor who came looking for exactly this course helps nobody. Archived
 * rows are already excluded from every `status = 'published'` list, count
 * and the sitemap, so the only way to reach one is a direct URL.
 */
export async function getArchivedProgramBySlug(
  universitySlug: string,
  programSlug: string,
): Promise<DiscontinuedProgram | null> {
  const supabase = createPublicClient(["programs:list", `program:${programSlug}`, `university:${universitySlug}`, "universities:list"], PROGRAM_DETAIL_REVALIDATE_SECONDS);
  const { data, error } = await supabase
    .from("programs")
    .select(
      `slug, name, cricos_code, discontinued_note, updated_at, degree_level_id,
       degree_level:degree_levels(name), subject:subjects(slug, name),
       university:universities!inner(slug, name, city, apply_url, status, country:countries!inner(is_launched))`,
    )
    .eq("slug", programSlug)
    .eq("university.slug", universitySlug)
    .eq("status", "archived")
    .eq("university.status", "published")
    .eq("university.country.is_launched", true)
    .maybeSingle();

  if (error) throw error;
  return (data as unknown as DiscontinuedProgram) ?? null;
}

/**
 * Career/PR-pathway occupations linked to a program (migration 0030). Only
 * published occupations are returned — `program_occupations` itself has no
 * draft workflow (it's a pure join, see the migration), so visibility is
 * enforced by filtering on the joined occupation's status here.
 */
export async function getProgramOccupations(programId: string): Promise<ProgramOccupation[]> {
  const supabase = createPublicClient([`program-occupations:${programId}`], PROGRAM_DETAIL_REVALIDATE_SECONDS);
  const { data, error } = await supabase
    .from("program_occupations")
    .select(
      "relevance, pathway_note, occupation:occupations!inner(slug, name, anzsco_code, summary, assessing_authority, visa_pathway_note, mltssl, stsol, rol, csol, status)",
    )
    .eq("program_id", programId)
    .eq("occupation.status", "published")
    .order("relevance");

  if (error) throw error;
  return (data ?? []) as unknown as ProgramOccupation[];
}

export type RelatedProgram = {
  slug: string;
  name: string;
  degree_level: { name: string } | null;
  university: { slug: string; name: string } | null;
};

/**
 * Published courses with comparable titles in the same subject and study
 * level. Prefer no recommendation over a weak match; the subject browse link
 * remains available. Excludes the current program and exit-only awards.
 */
export async function getRelatedProgramsBySubject(
  subjectSlug: string,
  excludeProgramId: string,
  degreeLevelId: number | null,
  programName: string,
  limit = 6,
): Promise<RelatedProgram[]> {
  const prefix = relatedTitlePrefix(programName);
  if (!prefix || degreeLevelId == null) return [];
  // The same subject/degree/title pool can be used by every matching
  // course instead of putting its unique database ID into the cache URL.
  // Match the detail page fallback TTL and expire with publishes.
  const supabase = createPublicClient([`related-programs:${subjectSlug}`, "programs:list", "universities:list"], PROGRAM_DETAIL_REVALIDATE_SECONDS);
  const query = supabase
    .from("programs")
    .select(
      "id, slug, name, degree_level:degree_levels(name), subject:subjects!inner(slug), university:universities!inner(slug, name, status, country:countries!inner(is_launched))",
    )
    .eq("subject.slug", subjectSlug)
    .eq("status", "published")
    .eq("university.status", "published")
    .eq("university.country.is_launched", true)
    // Only siblings that still have a page of their own (migration 0040).
    .eq("has_own_page", true)
    // Prefer siblings at the same study level (other master's, other
    // bachelor's) — a far more useful cross-link than an alphabetical mix.
    .eq("degree_level_id", degreeLevelId)
    .ilike("name", `${prefix}%`)
    .not("name", "ilike", "%exit%only%");
  // Fetch one extra row to preserve the existing candidate budget after
  // excluding the current course. ID provides a stable tie-break for titles
  // offered by multiple universities.
  const { data, error } = await query.order("name").order("id").limit(limit * 2 + 1);

  if (error) throw error;
  return ((data ?? []) as unknown as (RelatedProgram & { id: string })[])
    .filter((candidate) => candidate.id !== excludeProgramId)
    .slice(0, limit * 2)
    .filter((candidate) => isComparableCourseTitle(programName, candidate.name))
    .filter((candidate) => !standaloneUnconfirmed(candidate.id))
    .slice(0, limit)
    .map(({ slug, name, degree_level, university }) => ({ slug, name, degree_level, university }));
}

/**
 * Resolves a legacy `/programs/{uuid}` URL to its current slug URL. The UUID
 * is the immutable primary key, so this lookup (and the 301 the route issues
 * from it) is permanent — no redirect table needed.
 */
export async function resolveProgramSlugById(
  programId: string,
): Promise<{ universitySlug: string; programSlug: string } | null> {
  const supabase = createPublicClient(["programs:list"], PROGRAM_DETAIL_REVALIDATE_SECONDS);
  const { data, error } = await supabase
    .from("programs")
    .select("slug, university:universities!inner(slug, status, country:countries!inner(is_launched))")
    .eq("id", programId)
    .eq("status", "published")
    .eq("university.country.is_launched", true)
    .maybeSingle();

  if (error) throw error;
  const row = data as unknown as
    | { slug: string; university: { slug: string; status: string } | null }
    | null;
  if (!row || !row.university || row.university.status !== "published") return null;
  return { universitySlug: row.university.slug, programSlug: row.slug };
}

export type SitemapProgramRow = {
  slug: string;
  // `last_verified_at`, not the row's generic `updated_at` — the latter
  // bumps on any write to the row (including unrelated admin/back-office
  // edits), so it drifts from what the page actually tells a reader ("Last
  // verified {date}") and from `dateModified` in the page's own JSON-LD.
  // Sitemap <lastmod> should describe the same fact those two already do.
  last_verified_at: string | null;
  university: { slug: string; status: string } | null;
  degree_level?: { name: string } | null;
};

/**
 * Every indexable published program at a launched university, with its
 * parent university's slug, for the sitemap. Indexability is filtered in SQL
 * via the `content_indexable` generated column (migration 0023) — pulling
 * the full `description`/`curriculum` text here to compute it in JS pushed
 * the response past Next's 2MB Data Cache limit. Paginated in pages of 1000
 * (PostgREST's default response cap).
 */
export async function listPublishedProgramsForSitemap(): Promise<SitemapProgramRow[]> {
  const supabase = createPublicClient(["programs:list"]);
  const pageSize = 1000;
  const rows: SitemapProgramRow[] = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("programs")
      .select(
        "slug, last_verified_at, degree_level:degree_levels(name), university:universities!inner(slug, status, country:countries!inner(is_launched))",
      )
      .eq("status", "published")
      .eq("content_indexable", true)
      // Manual override (migration 0038): rows flagged noindex stay out of
      // the sitemap, matching the page's own robots meta.
      .eq("seo_noindex", false)
      .eq("university.status", "published")
      .eq("university.country.is_launched", true)
      // Without an explicit order, PostgREST doesn't guarantee stable row
      // order across separate paginated requests; a row updated between two
      // .range() calls can shift pages and get emitted twice (seen live: a
      // duplicate Wollongong Master of Public Health <loc>). id is unique and
      // immutable, so it can't itself cause pages to shift.
      .order("id")
      .range(from, from + pageSize - 1);

    // A transient error mid-pagination returns the rows gathered so far rather
    // than throwing: the sitemap route must never 500 (Google reports that as
    // "couldn't fetch" and is slow to retry). A briefly short sitemap recovers
    // on the next revalidation.
    if (error) {
      console.error("[sitemap] program page fetch failed at offset", from, error);
      break;
    }
    rows.push(...((data ?? []) as unknown as SitemapProgramRow[]).filter(p => !isAibUndergraduate(p.university?.slug, p.degree_level?.name)));
    if (!data || data.length < pageSize) break;
  }

  return rows;
}
