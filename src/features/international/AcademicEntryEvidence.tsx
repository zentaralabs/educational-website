import { evidenceForCountry } from "./academic-entry-evidence";
import { AcademicBenchmarkCheck } from "./AcademicBenchmarkCheck";

const scopeDescriptions = {
  "indicative-benchmark": "Published benchmark",
  "qualifying-pathway": "Qualifying pathway",
  "individual-assessment": "Check with admissions",
  "prior-learning": "Prior-learning guidance",
};

export function AcademicEntryEvidence({ countryCode }: { countryCode: string }) {
  const evidence = evidenceForCountry(countryCode);
  if (!evidence.length) return null;
  const comparableRules = evidence.filter(rule => rule.benchmark);
  return (
    <section className="my-8" aria-labelledby="academic-entry-evidence-heading">
      <h2 id="academic-entry-evidence-heading" className="mb-3 text-2xl font-semibold text-ink">Check academic requirements</h2>
      <p className="mb-4 text-sm leading-relaxed text-slate">Compare published examples from selected providers. Entry depends on your exact qualification, course and application. This is not a visa assessment.</p>
      {comparableRules.length > 0 && <AcademicBenchmarkCheck rules={comparableRules} />}
      <details className="mt-4 rounded-xl border border-line bg-paper p-4">
        <summary className="cursor-pointer font-semibold text-ink">View all {evidence.length} published examples and official sources</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {evidence.map(rule => (
          <article key={rule.id} className="rounded-xl border border-line p-4">
            <span className="text-xs font-semibold uppercase text-status-open">{scopeDescriptions[rule.ruleType]}</span>
            <h3 className="mt-1 text-lg font-semibold text-ink">{rule.provider} · {rule.scopeLabel}</h3>
            <p className="mt-1 text-sm font-medium text-ink">{rule.credentialLabel}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink">{rule.summary}</p>
            <p className="mt-2 text-sm leading-relaxed text-slate">{rule.limitations}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate">
              <a href={rule.sourceUrl} className="text-status-open underline underline-offset-2">Official requirements</a>
              <span>Checked <time dateTime={rule.checkedAt}>{rule.checkedAt}</time></span>
            </div>
          </article>
        ))}
        </div>
      </details>
    </section>
  );
}
