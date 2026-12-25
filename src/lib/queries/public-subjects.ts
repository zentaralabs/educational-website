import { standaloneUnconfirmed } from "@/lib/course-registration";
import { createPublicClient } from "@/lib/supabase/public";

export type SubjectSummary = {
  slug: string;
  name: string;
  programCount: number;
  universityCount: number;
  minTuition: number | null;
};

type ProgRow = {
  id: string;
  slug: string;
  name: string;
  tuition_international: number | null;
  tuition_international_max: number | null;
  currency: string | null;
  duration_years: number | null;
  ielts_overall: number | null;
  has_own_page: boolean;
  degree_level: { name: string } | null;
  subject: { id: number; slug: string | null; name: string } | null;
  university: {
    slug: string;
    name: string;
    city: string | null;
    status: string;
    ielts_overall: number | null;
    country: { is_launched: boolean } | null;
  } | null;
};

const PROG_SELECT =
  "id, slug, name, tuition_international, tuition_international_max, currency, duration_years, ielts_overall, has_own_page, " +
  "degree_level:degree_levels!inner(name), " +
  "subject:subjects!inner(id, slug, name), " +
  "university:universities!inner(slug, name, city, status, ielts_overall, country:countries!inner(is_launched))";

type SubjectSummaryRow = {
  id: string;
  tuition_international: number | null;
  subject: { slug: string | null; name: string } | null;
  university: { slug: string } | null;
};

// The subject index, search, quiz and sitemap need counts/minimum fees,
// not the detailed program card payload. Keep the same inner joins and
// filters as the detailed subject page, but avoid transferring unused
// fields for thousands of programs.
const SUMMARY_SELECT =
  "id, tuition_international, degree_level:degree_levels!inner(name), " +
  "subject:subjects!inner(slug, name), " +
  "university:universities!inner(slug, status, country:countries!inner(is_launched))";

/**
 * Excludes diploma/pathway programs so they never win a "cheapest"
 * comparison against real degrees (see memory:
 * data-quality-findings-2026-09-13, Finding 1). Two layers: the
 * `degree_level` tag catches correctly-classified rows, and the name-prefix
 * check catches the ~471 diploma/certificate programs still mistagged
 * "Undergraduate" (confirmed live: a Box Hill Institute "Diploma of
 * Nursing" outranking every real Bachelor of Nursing). Doesn't match
 * "Graduate Certificate" — that's a genuine postgraduate credential, not a
 * vocational one, and doesn't start with "certificate".
 */
async function fetchProgramPages<Row = ProgRow>(
  supabase: ReturnType<typeof createPublicClient>,
  scopeSlug?: string,
  selection = PROG_SELECT,
): Promise<Row[]> {
  const pageSize = 1000;
  const rows: Row[] = [];
  for (let from = 0; ; from += pageSize) {
    let query = supabase
      .from("programs")
      .select(selection)
      .eq("status", "published")
      .eq("university.status", "published")
      .eq("university.country.is_launched", true)
      .neq("degree_level.name", "Foundation/Pathway")
      .not("name", "ilike", "diploma%")
      .not("name", "ilike", "certificate%")
      .not("name", "ilike", "advanced diploma%");
    if (scopeSlug) query = query.eq("subject.slug", scopeSlug);
    const { data, error } = await query.order("id").range(from, from + pageSize - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as unknown as Row[]));
    if (!data || data.length < pageSize) break;
  }
  return rows;
}

/** All subjects that have at least one published program in a launched country. */
export async function listPublishedSubjects(): Promise<SubjectSummary[]> {
  const supabase = createPublicClient(["programs:list", "universities:list"]);
  const rows = await fetchProgramPages<SubjectSummaryRow>(supabase, undefined, SUMMARY_SELECT);
  const bySubject = new Map<
    string,
    { name: string; unis: Set<string>; fees: number[]; count: number }
  >();
  for (const p of rows) {
    if (!p.subject?.slug) continue;
    const entry = bySubject.get(p.subject.slug) ?? {
      name: p.subject.name,
      unis: new Set<string>(),
      fees: [],
      count: 0,
    };
    entry.count += 1;
    if (p.university?.slug) entry.unis.add(p.university.slug);
    if (!standaloneUnconfirmed(p.id) && typeof p.tuition_international === "number" && p.tuition_international > 0)
      entry.fees.push(p.tuition_international);
    bySubject.set(p.subject.slug, entry);
  }

  return [...bySubject.entries()]
    .map(([slug, e]) => ({
      slug,
      name: e.name,
      programCount: e.count,
      universityCount: e.unis.size,
      minTuition: e.fees.length ? Math.min(...e.fees) : null,
    }))
    // Skip subjects too thin to make a useful landing page (Economics,
    // Mathematics, Physics currently have almost no program rows).
    .filter((s) => s.programCount >= 6)
    .sort((a, b) => b.programCount - a.programCount);
}

export type SubjectProgram = {
  id: string;
  slug: string;
  name: string;
  degreeLevel: string | null;
  durationYears: number | null;
  tuition: number | null;
  tuitionMax: number | null;
  currency: string;
  /** Published course-specific IELTS overall minimum only. */
  ielts: number | null;
  universitySlug: string;
  universityName: string;
  universityCity: string | null;
  /** False when the program was merged into its university's course list
   * (migration 0040): show it, but don't link to a page it no longer has. */
  hasOwnPage: boolean;
};

export type SubjectDetail = {
  slug: string;
  name: string;
  programs: SubjectProgram[];
  universities: { slug: string; name: string; city: string | null }[];
  minTuition: number | null;
  maxTuition: number | null;
  medianTuition: number | null;
};

export async function getSubjectBySlug(slug: string): Promise<SubjectDetail | null> {
  const supabase = createPublicClient([`subject:${slug}`, "programs:list", "universities:list"]);
  const rows = await fetchProgramPages(supabase, slug);
  if (rows.length === 0) return null;

  const programs: SubjectProgram[] = rows
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      degreeLevel: p.degree_level?.name ?? null,
      durationYears: standaloneUnconfirmed(p.id) ? null : p.duration_years,
      tuition: standaloneUnconfirmed(p.id) ? null : p.tuition_international,
      tuitionMax: standaloneUnconfirmed(p.id) ? null : p.tuition_international_max,
      currency: p.currency ?? "AUD",
      ielts: standaloneUnconfirmed(p.id) ? null : p.ielts_overall ?? null,
      universitySlug: p.university?.slug ?? "",
      universityName: p.university?.name ?? "",
      universityCity: p.university?.city ?? null,
      hasOwnPage: p.has_own_page,
    }))
    .sort((a, b) => {
      if (a.tuition == null) return 1;
      if (b.tuition == null) return -1;
      return a.tuition - b.tuition;
    });

  const fees = programs
    .map((p) => p.tuition)
    .filter((n): n is number => typeof n === "number" && n > 0)
    .sort((a, b) => a - b);

  const highest = programs.map((p) => p.tuitionMax ?? p.tuition).filter((n): n is number => typeof n === "number" && n > 0);

  const uniMap = new Map<string, { slug: string; name: string; city: string | null }>();
  for (const p of programs) {
    if (p.universitySlug && !uniMap.has(p.universitySlug))
      uniMap.set(p.universitySlug, {
        slug: p.universitySlug,
        name: p.universityName,
        city: p.universityCity,
      });
  }

  return {
    slug,
    name: rows[0].subject!.name,
    programs,
    universities: [...uniMap.values()].sort((a, b) => a.name.localeCompare(b.name)),
    minTuition: fees[0] ?? null,
    maxTuition: highest.length ? Math.max(...highest) : null,
    medianTuition: fees.length ? fees[Math.floor(fees.length / 2)] : null,
  };
}
