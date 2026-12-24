/** Presentation only: never extract prices, dates or eligibility claims as facts. */
const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const sentences = (text: string) => Array.from(segmenter.segment(text), ({ segment }) => segment.trim()).filter(Boolean);
const blocks = (text: string) => text.trim().split(/\r?\n\s*\r?\n/).map((block) => block.trim()).filter(Boolean);

/** Smaller reading units, with original wording, punctuation and order preserved.
 * Preserve existing lists and single newlines, rather than guessing their meaning.
 */
export function readingParagraphs(text: string): string[] {
  return blocks(text).flatMap((block) => {
    if (block.includes("\n") || words(block) <= 65) return [block];
    const result: string[] = [];
    let current = "";
    for (const sentence of sentences(block)) {
      if (current && words(current + " " + sentence) > 55) {
        result.push(current);
        current = sentence;
      } else current = current ? current + " " + sentence : sentence;
    }
    if (current) result.push(current);
    return result;
  });
}

export type OverviewDetail = { title: string; text: string };
export type CourseOverview = { lead: string; details: OverviewDetail[]; sourceNote: string | null; compact: boolean };

function titledDetail(text: string, index: number): OverviewDetail {
  // Only promote explicit, short topical prefixes; never invent facts or
  // classify arbitrary writing based on an isolated keyword in the middle.
  const explicit = text.match(/^([\p{L}\d][\p{L}\d\s&()'’–-]{0,55}):\s+([\s\S]+)$/u);
  if (explicit && /\b(fees?|tuition|costs?|scholarships?|intakes?|applications?|applying|deadlines?|entry|admission|english|accreditation|placements?|campus|career|pathways?|duration|study|curriculum|structure)\b/i.test(explicit[1])) {
    return { title: explicit[1].trim(), text: explicit[2].trim() };
  }
  const starts: Array<[RegExp, string]> = [
    [/^choose\b/i, "Study options and specialisations"],
    [/^(?:the university|the course|the program|the degree) (?:lists|is|has|holds)\b[^.]{0,120}\baccredit(?:ation|ed)\b/i, "Accreditation and career considerations"],
    [/^(?:clinical placements?|placements?)\b/i, "Placement experience"],
    [/^(?:graduates|career (?:paths|opportunities))\b/i, "Career considerations"],
    [/^(?:international applicants|applicants from|applying from)\b/i, "Applying to the course"],
    [/^(?:fees?|tuition|scholarships?)\b/i, "Fees and financial support"],
    [/^(?:intakes?|applications?|deadlines?)\b/i, "Intakes and applications"],
  ];
  const match = starts.find(([pattern]) => pattern.test(text));
  return { title: match?.[1] ?? `Course details ${index + 1}`, text };
}

/** Compact introduction for long descriptions, with all existing detail in
 * native disclosure panels. Short descriptions stay fully visible.
 */
export function buildCourseOverview(description: string): CourseOverview {
  const paragraphs = blocks(description);
  if (words(description) <= 125) {
    return { lead: description.trim(), details: [], sourceNote: null, compact: true };
  }
  let sourceNote: string | null = null;
  const last = paragraphs.at(-1);
  if (last && words(last) <= 30 && /^(?:official|sources?)\b/i.test(last) && /\b(?:reviewed|verified|checked)\b/i.test(last)) {
    sourceNote = paragraphs.pop()!;
  }
  const first = paragraphs.shift() ?? "";
  const firstSentences = first.includes("\n") ? [first] : sentences(first);
  let lead = firstSentences.shift() ?? "";
  const next = firstSentences[0];
  // A leading question alone isn't a useful summary. Keep its answer.
  if (next && (lead.endsWith("?") || words(lead + " " + next) <= 48)) {
    lead += " " + firstSentences.shift();
  }
  // A third short sentence can carry a crucial qualification of the lead.
  if (firstSentences[0] && words(lead + " " + firstSentences[0]) <= 66) {
    lead += " " + firstSentences.shift();
  }
  const details: OverviewDetail[] = [];
  if (firstSentences.length) details.push({ title: "More about this degree", text: firstSentences.join(" ") });
  paragraphs.forEach((paragraph, index) => details.push(titledDetail(paragraph, index)));
  return { lead, details, sourceNote, compact: false };
}

export type ReadingUnit =
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: Array<{ label: string | null; text: string }> };

function bulletItem(text: string) {
  // An editorial "Label: value" becomes an actual bold label. Plain sentences
  // retain their original meaning and all qualifications in the same item.
  const labelled = text.match(/^([\p{L}\d][\p{L}\d\s&()'’–-]{0,52}):\s+([\s\S]+)$/u);
  return labelled ? { label: labelled[1].trim(), text: labelled[2].trim() } : { label: null, text };
}

/** Support explicitly authored lists without interpreting arbitrary HTML.
 * For existing detail prose, make longer passages scannable as sentences.
 */
export function readingUnits(text: string, preferBullets = false): ReadingUnit[] {
  return blocks(text).flatMap((block): ReadingUnit[] => {
    const lines = block.split(/\r?\n/);
    const explicit = lines.map((line) => line.match(/^\s*[-*•]\s+(.+)$/));
    if (explicit.every(Boolean)) {
      return [{ kind: "list", items: explicit.map((match) => bulletItem(match![1])) }];
    }
    const parts = sentences(block);
    if (preferBullets && !block.includes("\n") && parts.length >= 3) {
      return [{ kind: "list", items: parts.map((part) => ({ label: null, text: part })) }];
    }
    return readingParagraphs(block).map((paragraph) => ({ kind: "paragraph", text: paragraph }));
  });
}
