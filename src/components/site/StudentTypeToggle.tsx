"use client";

import { useStudentType } from "@/lib/student-type";

/** Compact header pill so the domestic/international choice is visible and changeable from anywhere, not just the homepage. */
export function StudentTypeToggle() {
  const { resolved, setStudentType } = useStudentType();

  return (
    <div className="inline-flex max-w-full items-center rounded-full border border-ink/15 p-1 font-utility text-xs sm:text-sm">
      {(["domestic", "international"] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setStudentType(option)}
          aria-pressed={resolved === option}
          className={`rounded-full px-2.5 py-2 capitalize sm:px-4 transition-colors duration-150 ${
            resolved === option
              ? "bg-ink text-paper"
              : "text-slate hover:text-ink"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
