"use client";
import { useState } from "react";
import { compareAcademicBenchmark, type EntryEvidence } from "./academic-entry-evidence";

export function AcademicBenchmarkCheck({ rules }: { rules: readonly EntryEvidence[] }) {
  const [ruleId, setRuleId] = useState("");
  const [score, setScore] = useState("");
  const [result, setResult] = useState("");
  const rule = rules.find(r => r.id === ruleId);
  const benchmark = rule?.benchmark;
  function check() {
    if (!rule || !benchmark || !score.trim()) { setResult("Choose an exact published qualification and enter its score."); return; }
    const outcome = compareAcademicBenchmark({ countryCode: rule.countryCode, credentialId: rule.credentialId, provider: rule.provider, scopeId: rule.scopeId, scale: benchmark.scale, score: Number(score) });
    if (outcome === "benchmark-met") setResult("Your entered score meets this published benchmark. This is not an admission or visa decision; other requirements still apply.");
    else if (outcome === "benchmark-not-met") setResult("Your entered score is below this published benchmark. Ask the provider about alternative entry or pathways.");
    else if (outcome === "invalid-score") setResult("Enter a score within the stated scale.");
    else setResult("No automatic comparison is available for this qualification.");
  }
  return (
    <div className="mt-4 rounded-xl border border-line bg-mist p-4">
      <h3 className="text-lg font-semibold text-ink">Compare your score privately</h3>
      <p className="mt-1 text-sm text-slate">Only choose a qualification if its name, score scale and target course group or pathway match yours. Your input stays in this component and is not submitted or saved.</p>
      <label className="mt-3 block text-sm font-medium text-ink" htmlFor="academic-rule">Exact qualification and target</label>
      <select className="mt-1 block w-full rounded-lg border border-line bg-white p-2 text-sm text-ink" id="academic-rule" value={ruleId} onChange={event => { setRuleId(event.target.value); setScore(""); setResult(""); }}>
        <option value="">Choose a published example</option>
        {rules.map(item => <option key={item.id} value={item.id}>{item.provider} · {item.scopeLabel} · {item.credentialLabel}</option>)}
      </select>
      {benchmark && <>
        <label className="mt-3 block text-sm font-medium text-ink" htmlFor="academic-score">{benchmark.scale === "gpa-4" ? "Overall GPA (0–4)" : "Percentage (0–100)"}</label>
        <input id="academic-score" className="mt-1 block w-full max-w-xs rounded-lg border border-line bg-white p-2 text-sm text-ink" type="number" inputMode="decimal" min={0} max={benchmark.scale === "gpa-4" ? 4 : 100} step="any" value={score} onChange={event => { setScore(event.target.value); setResult(""); }} />
        <button type="button" onClick={check} className="mt-3 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">Compare published benchmark</button>
      </>}
      {!benchmark && <p className="mt-3 text-sm text-slate">Not listed? Use the official requirements above or contact the provider.</p>}
      <p aria-live="polite" className="mt-3 text-sm font-medium text-ink">{result}</p>
    </div>
  );
}
