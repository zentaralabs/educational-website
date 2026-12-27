import type { OriginCountry } from "@/lib/origin-countries";
import { readingRow, type ReadingSection } from "./country-guide-reading";

/** The Bangladesh source paragraphs deliberately have editorial breakpoints.
 * If a later fact update changes the copy, render its entire original paragraph
 * rather than dropping text or applying a guessed split.
 */
function splitAtKnownSentences(paragraph: string, markers: string[]): string[] {
  const pieces: string[] = [];
  let start = 0;
  for (const marker of markers) {
    const end = paragraph.indexOf(marker, start);
    if (end <= start) return [paragraph];
    pieces.push(paragraph.slice(start, end).trim());
    start = end;
  }
  pieces.push(paragraph.slice(start).trim());
  return pieces.join(" ") === paragraph ? pieces : [paragraph];
}

const safetyPrefixes = [
  "Apply through the university's international portal",
  "Have certified academic transcripts and certificates ready.",
  "Most universities run February and July intakes",
  "Bangladesh has no dedicated licensing authority",
  "The Australian High Commission in Dhaka lists specific warning signs",
];

const safetyActions = [
  "Confirm the agent appears on the university's own published list of authorised agents.",
  "Treat any guaranteed visa outcome as a warning sign.",
  "Avoid paying into a private or personal account instead of an official channel.",
  "Do not pay extra to speed up a biometrics appointment or agree to give false information.",
  "Keep access to your own ImmiAccount and check what it actually shows.",
];

const officialSafetySource = "https://bangladesh.embassy.gov.au/daca/scam-safe.html";

export function CountryApplication({ country }: { country: OriginCountry }) {
  const paragraphs = country.applying;
  const hasBangladeshLayout = country.slug === "bangladesh"
    && paragraphs.length === safetyPrefixes.length
    && safetyPrefixes.every((prefix, index) => paragraphs[index].startsWith(prefix));

  if (!hasBangladeshLayout) {
    return (
      <div className="divide-y divide-line">
        {paragraphs.map((p, i) => {
          const { label, pieces } = readingRow(country.slug, "applying", i, p);
          return (
            <div key={i} className="py-4 first:pt-0 last:pb-0">
              {label && (
                <h3 className="mb-2 flex items-center gap-2 font-body text-base font-semibold text-ink">
                  <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded bg-status-open/70" />
                  {label}
                </h3>
              )}
              {country.slug === "nepal" && i === 1 && pieces.length > 1 ? (
                <ul className="list-disc space-y-2 pl-5 marker:text-status-open font-body text-base leading-relaxed text-ink/85">
                  {pieces.map((piece, j) => <li key={j}>{piece}</li>)}
                </ul>
              ) : (
                <div className="space-y-2 font-body text-base leading-relaxed text-ink/85">
                  {pieces.map((piece, j) => <p key={j}>{piece}</p>)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const planningLabels = ["Choose your application route", "Prepare documents early", "Check intake dates"];
  const agentContext = splitAtKnownSentences(paragraphs[3], [
    "In July 2026, police in Dhaka",
    "Before you pay anyone, confirm the agent",
  ]);
  const warningContext = splitAtKnownSentences(paragraphs[4], [
    "It also warns that a genuine agent",
    "In August 2026, Australia joined",
    "Separately, Australia's Department of Home Affairs",
  ]);

  return (
    <div className="space-y-6">
      <ol className="grid gap-2">
        {paragraphs.slice(0, 3).map((p, i) => (
          <li key={planningLabels[i]} className="rounded-xl border border-line bg-paper p-4">
            <h3 className="flex items-start gap-2 font-body text-base font-semibold text-ink">
              <span aria-hidden="true" className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mist font-utility text-xs text-brand">{i + 1}</span>
              {planningLabels[i]}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/85">{p}</p>
          </li>
        ))}
      </ol>
      <section id="agent-safety" aria-labelledby="agent-safety-title" className="scroll-mt-6 rounded-xl border border-line bg-mist/50 p-4 sm:p-5">
        <h3 id="agent-safety-title" className="font-display text-xl font-semibold text-ink">Before you pay an education agent</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink">
          {safetyActions.map((action) => <li key={action}>{action}</li>)}
        </ul>
        {country.sources.includes(officialSafetySource) && (
          <a href={officialSafetySource} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-2">
            Australian High Commission: visa scam warnings
          </a>
        )}
      </section>
      <div className="space-y-4">
        <div>
          <h3 className="mb-2 font-body text-base font-semibold text-ink">Why checking your agent matters</h3>
          <div className="space-y-3 text-sm leading-relaxed text-ink/85">
            {agentContext.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </div>
        <div>
          <h3 className="mb-2 font-body text-base font-semibold text-ink">Official visa fraud warnings and response</h3>
          <div className="space-y-3 text-sm leading-relaxed text-ink/85">
            {warningContext.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Preserve the original source prose; only use reviewed editorial breaks. */
export function CountryGuideParagraphs({ country, section }: { country: OriginCountry; section: Exclude<ReadingSection, "applying"> }) {
  return <>{(country[section] ?? []).flatMap((paragraph, index) =>
    readingRow(country.slug, section, index, paragraph).pieces.map((piece, pieceIndex) =>
      <p key={`${index}-${pieceIndex}`}>{piece}</p>))}</>;
}
