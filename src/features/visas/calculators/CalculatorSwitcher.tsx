import Link from "next/link";

const tests = [
  {
    id: "federal",
    href: "/visas/points-calculator",
    title: "Federal Points Test",
    detail: "SkillSelect · 189 / 190 / 491",
    description: "Estimate your Australian skilled visa points.",
    badge: "65-point minimum",
  },
  {
    id: "victoria",
    href: "/visas/victorian-points-calculator",
    title: "Victorian Points Test (VPT)",
    detail: "Victoria · ROI ranking · 190 / 491",
    description: "Estimate your separate state nomination score.",
    badge: "2026–27",
  },
] as const;

export function CalculatorSwitcher({ active }: { active: "federal" | "victoria" }) {
  return (
    <nav aria-label="Choose points calculator" className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-3">
      {tests.map(test => {
        const selected = test.id === active;
        return (
          <Link
            key={test.id}
            href={test.href}
            prefetch={false}
            aria-current={selected ? "page" : undefined}
            className={`group relative flex min-w-0 flex-col rounded-lg border-2 px-2.5 py-2 sm:px-4 sm:py-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-status-open sm:px-5 ${selected ? "border-status-open bg-status-open/5" : "border-line bg-paper hover:border-status-open hover:bg-mist/50"}`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-[0.65rem] leading-snug font-semibold text-status-open sm:text-xs">{test.detail}</span>
              <span className={`hidden shrink-0 rounded px-2 py-1 text-[0.68rem] font-semibold sm:inline-block ${selected ? "bg-status-open text-white" : "bg-mist text-ink"}`}>
                {selected ? "Selected" : test.badge}
              </span>
            </span>
            <span className="mt-1.5 flex items-center justify-between gap-1 font-display text-base font-semibold leading-tight text-ink sm:gap-2 sm:text-xl">
              {test.title}
              {!selected && <span aria-hidden="true" className="text-status-open transition-transform group-hover:translate-x-1">→</span>}
            </span>
            <span className="mt-1 hidden text-xs leading-relaxed text-slate sm:block sm:text-sm">{test.description}</span>
          </Link>
        );
      })}
    </nav>
  );
}
