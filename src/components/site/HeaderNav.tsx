"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { SearchIcon } from "./icons";

type NavLink = { label: string; href: string; hint?: string };
type NavItem = NavLink | { label: string; children: NavLink[] };

const NAV: NavItem[] = [
  {
    label: "Study",
    children: [
      { label: "Universities", href: "/universities", hint: "Explore Australian universities" },
      { label: "Courses", href: "/study", hint: "Browse programs by subject" },
      { label: "Scholarships", href: "/scholarships", hint: "Find funding opportunities" },
      { label: "Intake deadlines", href: "/deadlines", hint: "Application closing dates" },
      { label: "Compare universities", href: "/compare", hint: "Universities side by side" },
      { label: "University shortlists", href: "/best", hint: "Explore options by goal" },
      { label: "By country", href: "/international", hint: "Applying from India, Nepal, China and more" },
    ],
  },
  {
    label: "Work",
    children: [
      { label: "Skilled occupations", href: "/occupations", hint: "Career and qualification pathways" },
      { label: "Skilled migration points", href: "/visas/points-calculator", hint: "Estimate federal points" },
      { label: "Victorian points calculator", href: "/visas/victorian-points-calculator", hint: "Estimate Victoria ROI ranking points" },
      { label: "Invitation rounds", href: "/visas/invitation-rounds", hint: "Published SkillSelect results" },
    ],
  },
  {
    label: "Visas",
    children: [
      { label: "All visa subclasses", href: "/visas", hint: "Student, graduate, skilled, family, working holiday" },
      { label: "Policy updates", href: "/updates", hint: "Student visa and policy changes" },
      { label: "Points calculator", href: "/visas/points-calculator", hint: "Estimate your skilled migration score" },
    ],
  },
  {
    label: "Tools",
    children: [
      { label: "Cost of living", href: "/cost-of-living", hint: "Monthly budgets by city" },
      { label: "Cost calculator", href: "/cost-calculator", hint: "Estimate your total cost of study" },
      { label: "Course match", href: "/quiz", hint: "Find courses based on your preferences" },
      { label: "WAM calculator", href: "/wam-calculator", hint: "Weighted Average Mark" },
      { label: "IELTS to PTE converter", href: "/ielts-pte-calculator", hint: "Compare English test scores" },
    ],
  },
  {
    label: "Guides",
    children: [
      { label: "How-to guides", href: "/guides", hint: "Step-by-step information" },
      { label: "Blog", href: "/blog", hint: "Analysis and longer reads" },
    ],
  },
];

// py-3 keeps tap targets close to the ~44-48px minimum recommended for
// touch (20px line-height + 24px padding at text-sm, 24px + 24px at
// sm:text-base) instead of the ~32px it was before.
const linkClass =
  "rounded-md px-2 py-3 font-body text-sm sm:px-3 font-medium whitespace-nowrap text-ink/75 transition-colors duration-150 hover:text-ink sm:text-base";

function isLink(item: NavItem): item is NavLink {
  return "href" in item;
}

/**
 * Top nav. The grouped entries are click-to-open menu buttons, which behave
 * the same on touch, mouse, and keyboard (the previous hover-only CSS menus
 * could not be opened by tapping). Closing: outside click, Escape, choosing
 * an item, or navigating to a new route.
 */
export function HeaderNav() {
  const [openLabel, setOpenLabel] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const router = useRouter();
  const pathname = usePathname();

  const close = () => setOpenLabel(null);

  // Close on outside click / Escape.
  useEffect(() => {
    if (openLabel === null) return;
    function onPointerDown(e: PointerEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenLabel(null);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenLabel(null);
        if (openLabel === "__mobile") mobileButton.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openLabel]);

  // Site-wide Cmd/Ctrl+K: jump to /search from anywhere. HeaderNav renders
  // on every page, so this is the one place that can make the shortcut work
  // outside the homepage and /search itself. On /search already, SearchBar's
  // own listener focuses the input instead — this one steps aside there.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (pathname === "/search") return;
        e.preventDefault();
        router.push("/search");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pathname, router]);

  return (
    <nav
      ref={navRef}
      aria-label="Main navigation"
      className="flex shrink-0 items-center gap-x-1 lg:relative"
    >
      {NAV.map((item) => {
        if (isLink(item)) {
          return (
            <Link prefetch={false}
              key={item.label}
              href={item.href}
              className={`hidden lg:block ${linkClass}`}
              onClick={close}
            >
              {item.label}
            </Link>
          );
        }

        const open = openLabel === item.label;
        const panelId = `${menuId}-${item.label.replace(/\W+/g, "-")}`;

        return (
          <div key={item.label} className="hidden lg:relative lg:block">
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() =>
                setOpenLabel((cur) => (cur === item.label ? null : item.label))
              }
              className={`${linkClass} inline-flex items-center gap-1 ${
                open ? "text-ink" : ""
              }`}
            >
              {item.label}
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                className={`h-3 w-3 text-ink/40 transition-transform duration-150 ${
                  open ? "rotate-180" : ""
                }`}
              >
                <path
                  d="M2.5 4.5 6 8l3.5-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <div
              id={panelId}
              hidden={!open}
              className="absolute inset-x-0 top-full z-30 pt-1 lg:inset-x-auto lg:right-0 lg:pt-2"
            >
              <div className="max-h-[65vh] w-full overflow-y-auto rounded-lg border border-ink/10 bg-paper p-1.5 shadow-lg shadow-ink/5 lg:w-72">
                {item.children.map((child) => (
                  <Link
                    key={child.href}
                    href={child.href}
                    prefetch={false}
                    onClick={close}
                    className="block rounded-md px-3 py-2.5 transition-colors duration-150 hover:bg-ink/5"
                  >
                    <span className="block font-body text-sm font-medium text-ink">
                      {child.label}
                    </span>
                    {child.hint ? (
                      <span className="mt-0.5 block font-body text-xs text-ink/55">
                        {child.hint}
                      </span>
                    ) : null}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      <Link prefetch={false}
        href="/search"
        onClick={close}
        aria-label="Search"
        title="Search (⌘K)"
        className="flex h-11 w-11 items-center justify-center rounded-md text-ink/75 transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
      >
        <SearchIcon className="h-[18px] w-[18px]" />
      </Link>
      <button
        ref={mobileButton}
        type="button"
        aria-label={openLabel === "__mobile" ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={openLabel === "__mobile"}
        aria-controls={`${menuId}-mobile`}
        onClick={() => setOpenLabel((current) => current === "__mobile" ? null : "__mobile")}
        className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-paper text-ink hover:bg-mist lg:hidden"
      >
        {openLabel === "__mobile" ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 6 12 12M18 6 6 18" /></svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        )}
      </button>
      <div id={`${menuId}-mobile`} hidden={openLabel !== "__mobile"} className="absolute inset-x-3 top-full mt-2 max-h-[65dvh] overflow-y-auto rounded-xl border border-line bg-paper p-3 shadow-xl lg:hidden">
        {NAV.map((item) => isLink(item) ? (
          <Link prefetch={false} key={item.href} href={item.href} onClick={close} className="block rounded-md px-3 py-3 text-sm font-semibold text-ink">{item.label}</Link>
        ) : (
          <details key={item.label} open={item.label === "Study"} className="border-b border-line last:border-b-0">
            <summary className="cursor-pointer px-3 py-3 font-body text-sm font-semibold text-ink">{item.label}</summary>
            <div className="pb-2">
              {item.children.map((child) => (
                <Link key={child.href} href={child.href} prefetch={false} onClick={close} className="block rounded-md px-4 py-3 font-body text-sm text-slate hover:bg-mist hover:text-ink">{child.label}</Link>
              ))}
            </div>
          </details>
        ))}
      </div>
    </nav>
  );
}
