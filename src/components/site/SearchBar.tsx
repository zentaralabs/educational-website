"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatedPlaceholder } from "./AnimatedPlaceholder";

export function SearchBar({
  defaultValue = "",
  className = "mt-6",
  autoFocus = false,
  variant = "outline",
  placeholder,
}: {
  defaultValue?: string;
  className?: string;
  /** Focus on mount — for the dedicated /search page, not the homepage hero. */
  autoFocus?: boolean;
  /** "outline" is the default heavy-bordered box used site-wide. "pill" is a
   * softer, fully-rounded box with a leading search icon, for the /search
   * page's help-center-style hero. */
  variant?: "outline" | "pill";
  /** A fixed prompt for layouts that prioritize immediate clarity. */
  placeholder?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
    // Mount-only: this is the /search page's opening focus, not something
    // that should re-fire as `autoFocus` or `defaultValue` change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim())
      router.push(`/search?q=${encodeURIComponent(value.trim())}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`mx-auto flex w-full min-w-0 items-center gap-2 sm:gap-3 text-left text-slate transition-colors duration-200 ${
        variant === "pill"
          ? "rounded-full border border-line bg-paper px-3 py-3 sm:px-4 focus-within:border-status-open"
          : "rounded-lg border-[1.5px] border-ink px-5 py-4 focus-within:border-status-open"
      } ${className}`}
    >
      {variant === "pill" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="h-5 w-5 shrink-0 text-slate"
        >
          <circle cx="9" cy="9" r="6.5" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M18 18L14 14"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      )}
      <div className="relative flex min-w-0 flex-1 items-center">
        {!placeholder && !value && !focused && (
          <div className="pointer-events-none absolute inset-0 flex items-center overflow-hidden">
            <AnimatedPlaceholder />
          </div>
        )}
        <input
          ref={inputRef}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-label="Search universities, courses, visas, scholarships and guides"
          className="w-full min-w-0 flex-1 bg-transparent font-body text-base text-ink placeholder:text-slate outline-hidden!"
        />
      </div>
      <button
        type="submit"
        disabled={!value.trim()}
        aria-label="Search"
        className="shrink-0 rounded-md border border-status-open bg-status-open px-2.5 py-1.5 font-body text-sm font-semibold text-white transition-colors duration-150 hover:bg-status-open/90 disabled:cursor-not-allowed disabled:border-slate/40 disabled:bg-transparent disabled:font-normal disabled:text-slate/75 disabled:hover:bg-transparent"
      >
        Search
      </button>
    </form>
  );
}
