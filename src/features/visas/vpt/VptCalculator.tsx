"use client";

import { useState } from "react";
import { ScorePanel, workspaceClass, fieldClass } from "../calculators/ScorePanel";
import { calculateVpt, VPT_FACTORS, type VptAnswers, VPT_EARNINGS, VPT_SOURCE } from "./score";

export function VptCalculator() {
  const [answers, setAnswers] = useState<VptAnswers>({});
  const result = calculateVpt(answers);
  return (
    <section aria-labelledby="vpt-form-heading" className="mt-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="vpt-form-heading" className="font-display text-xl font-semibold">Estimate your VPT score</h2>
        <button type="button" onClick={() => setAnswers({})} className="min-h-11 shrink-0 px-2 text-xs font-medium text-status-open underline underline-offset-2 sm:text-sm">Reset answers</button>
      </div>
      <div className={workspaceClass}>
        <div className="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24">
          <ScorePanel title="Your Victorian ranking score" total={result.total} answered={result.answered} count={VPT_FACTORS.length} note={result.total === null ? "Complete all seven fields. Select only claims you can evidence." : "Estimated VPT points. No fixed pass mark; this is not an invitation prediction."} testId="vpt-total">
            <details className="mt-3 border-t border-line pt-3 text-xs text-slate">
              <summary className="cursor-pointer font-semibold text-ink">Points breakdown</summary>
              <dl className="mt-2 divide-y divide-line">
                {result.breakdown.map(row => (
                  <div key={row.id} className="flex items-center justify-between gap-2 py-2">
                    <dt>{row.title}</dt><dd className="font-semibold tabular-nums">{row.points ?? "—"}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </ScorePanel>
        </div>
        <div className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1">
          {[
            { title: "Your profile", factors: VPT_FACTORS.slice(0, 4) },
            { title: "Occupation, partner & earnings", factors: VPT_FACTORS.slice(4) },
          ].map(group => (
            <fieldset key={group.title} className="min-w-0 rounded-lg border border-line p-4">
              <legend className="px-1.5 text-sm font-semibold text-ink">{group.title}</legend>
              <div className="grid items-start gap-4 sm:grid-cols-2">
                {group.factors.map(factor => (
                  <div key={factor.id} className={factor.id === "partner" || factor.id === "earnings" ? "min-w-0 sm:col-span-2" : "min-w-0"}>
                    <label htmlFor={`vpt-${factor.id}`} className="mb-1.5 block text-sm font-semibold text-ink">{factor.title}</label>
                    <select id={`vpt-${factor.id}`} value={answers[factor.id] ?? ""} aria-describedby={`vpt-help-${factor.id}`}
                      onChange={event => setAnswers(prev => ({ ...prev, [factor.id]: event.target.value }))}
                      className={fieldClass}>
                      <option value="">Select your answer</option>
                      {factor.options.map(option => <option key={option.value} value={option.value}>{option.label} ({option.points} pts)</option>)}
                    </select>
                    <p id={`vpt-help-${factor.id}`} className="mt-1.5 text-xs leading-relaxed text-slate">
                      {factor.help}
                      {factor.id === "earnings" && <> <a className="underline underline-offset-2 text-status-open" href={VPT_EARNINGS}>Official earnings estimation guide</a>.</>}
                      {factor.id === "partner" && <> <a className="underline underline-offset-2 text-status-open" href={VPT_SOURCE}>Priority occupation list</a>.</>}
                    </p>
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          <p className="text-xs leading-relaxed text-slate">Calculated in your browser. This is not an eligibility check or a nomination decision.</p>
          <a href="#calculator-score" className="block rounded-md bg-status-open px-4 py-3 text-center text-sm font-semibold text-white lg:hidden">{result.total === null ? "View score & progress" : `View your score · ${result.total} points`}</a>
        </div>
      </div>
    </section>
  );
}
