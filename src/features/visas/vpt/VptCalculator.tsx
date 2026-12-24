"use client";

import { useState } from "react";
import { calculateVpt, VPT_FACTORS, type VptAnswers, VPT_EARNINGS, VPT_SOURCE } from "./score";

export function VptCalculator() {
  const [answers, setAnswers] = useState<VptAnswers>({});
  const result = calculateVpt(answers);
  return (
    <section aria-labelledby="vpt-form-heading" className="mt-6 border-y border-line py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="vpt-form-heading" className="font-display text-xl font-semibold">Estimate your VPT score</h2>
        <button type="button" onClick={() => setAnswers({})} className="min-h-11 px-2 text-sm font-medium text-status-open underline underline-offset-2">
          Reset answers
        </button>
      </div>
      <p className="mt-1 text-sm text-slate">Complete all seven fields. Not sure about a category? Confirm it in the official guidance before selecting.</p>
      <div className="mt-5 grid items-start gap-x-6 gap-y-5 sm:grid-cols-2">
        {VPT_FACTORS.map(factor => (
          <div key={factor.id} className={factor.id === "partner" || factor.id === "earnings" ? "sm:col-span-2" : ""}>
            <label htmlFor={`vpt-${factor.id}`} className="mb-1.5 block text-sm font-semibold text-ink">{factor.title}</label>
            <select id={`vpt-${factor.id}`} value={answers[factor.id] ?? ""} aria-describedby={`vpt-help-${factor.id}`}
              onChange={event => setAnswers(prev => ({ ...prev, [factor.id]: event.target.value }))}
              className="w-full min-h-11 rounded-md border border-line bg-paper px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-status-open">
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
      <div className="mt-7 border border-line bg-mist p-5 sm:p-6" aria-live="polite" aria-atomic="true">
        <p className="page-eyebrow">Your Victorian ranking score</p>
        <p className="mt-1 font-display text-4xl font-semibold tabular-nums text-ink" data-testid="vpt-total">
          {result.total === null ? "Not yet calculated" : result.total.toLocaleString("en-AU")}
        </p>
        <p className="mt-2 text-sm text-slate">
          {result.total === null ? `${result.answered} of 7 factors answered.` : "Estimated VPT points, not federal SkillSelect points. Victoria has no fixed VPT pass mark."}
        </p>
      </div>
      <dl className="mt-5 divide-y divide-line border-y border-line">
        {result.breakdown.map(row => (
          <div key={row.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <dt>{row.title}</dt><dd className="font-semibold tabular-nums">{row.points === null ? "Not selected" : row.points}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs leading-relaxed text-slate">Your selections are calculated in your browser. The result is an estimate, not an eligibility check, nomination decision or invitation prediction.</p>
    </section>
  );
}
