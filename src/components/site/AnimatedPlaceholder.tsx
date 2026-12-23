"use client";

import { useEffect, useState } from "react";

const PHRASES = [
  "Master of Data Science",
  "student visa 500",
  "University of Melbourne",
  "485 graduate visa",
  "scholarships for international students",
  "nursing degrees in Brisbane",
];

const TYPE_SPEED_MS = 45;
// Dwell on each finished phrase, then move on. Short enough that a visitor
// actually sees the variety (a course, a visa, a scholarship, a
// university) and understands the search covers all of it, not just
// universities.
const HOLD_MS = 2600;
const VANISH_MS = 450;

/**
 * Cycles through example searches with a typewriter effect, then dissolves
 * each one ("vapour" — blur + fade + drift up) before typing the next.
 * Purely decorative — the real <input> sits underneath and stays clickable
 * (see SearchBar). Skips the animation for prefers-reduced-motion, showing
 * a single static phrase instead.
 */
export function AnimatedPlaceholder() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [vanishing, setVanishing] = useState(false);

  useEffect(() => {
    // One-time media-query check on mount, not a state-sync loop — safe to
    // disable the "no setState in effect" rule here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const phrase = PHRASES[phraseIndex];

    if (!vanishing) {
      if (charCount < phrase.length) {
        const t = setTimeout(() => setCharCount((c) => c + 1), TYPE_SPEED_MS);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setVanishing(true), HOLD_MS);
      return () => clearTimeout(t);
    }

    const t = setTimeout(() => {
      setVanishing(false);
      setCharCount(0);
      setPhraseIndex((i) => (i + 1) % PHRASES.length);
    }, VANISH_MS);
    return () => clearTimeout(t);
  }, [charCount, vanishing, phraseIndex, reducedMotion]);

  const text = reducedMotion ? PHRASES[0] : PHRASES[phraseIndex].slice(0, charCount);

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap font-body text-base text-slate transition-all ease-out duration-150 ${
        vanishing
          ? "-translate-y-2 opacity-0 blur-sm [transition-duration:450ms]"
          : "translate-y-0 opacity-100 blur-none"
      }`}
    >
      {text}
      <span
        aria-hidden="true"
        className="animate-blink-caret ml-1 inline-block h-[1.4em] w-[3px] shrink-0 bg-ink"
      />
    </span>
  );
}
