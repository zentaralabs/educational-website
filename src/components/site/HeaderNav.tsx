"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { SearchIcon } from "./icons";

type NavLink = { label: string; href: string; hint?: string };
type NavGroup = { heading: string; links: NavLink[]; wide?: boolean };
type NavItem = NavLink | { label: string; groups: NavGroup[] };

const NAV: NavItem[] = [
  {
    label: "Study",
    groups: [
      {
        heading: "Find your course",
        links: [
          { label: "Universities", href: "/universities", hint: "Explore Australian institutions" },
          { label: "Courses by subject", href: "/study", hint: "Browse programs and tuition" },
          { label: "Compare universities", href: "/compare", hint: "Compare your options side by side" },
        ],
      },
      {
        heading: "Plan your application",
        links: [
          { label: "Intake deadlines", href: "/deadlines", hint: "Application closing dates" },
          { label: "University shortlists", href: "/best", hint: "Explore options by goal" },
          { label: "Course match", href: "/quiz", hint: "Find options based on your preferences" },
        ],
      },
      {
        heading: "Applying to Australia from…",
        wide: true,
        links: [
          { label: "Nepal", href: "/international/nepal" },
          { label: "India", href: "/international/india" },
          { label: "Bangladesh", href: "/international/bangladesh" },
          { label: "Pakistan", href: "/international/pakistan" },
          { label: "China", href: "/international/china" },
          { label: "Vietnam", href: "/international/vietnam" },
          { label: "Philippines", href: "/international/philippines" },
          { label: "All country guides", href: "/international" },
        ],
      },
    ],
  },
  {
    label: "Work & visas",
    groups: [
      {
        heading: "Explore visas",
        links: [
          { label: "All visa subclasses", href: "/visas", hint: "Student, graduate, skilled and more" },
          { label: "Skilled occupations", href: "/occupations", hint: "Career and qualification pathways" },
          { label: "Policy updates", href: "/updates", hint: "Student visa and policy changes" },
        ],
      },
      {
        heading: "Skilled migration",
        links: [
          { label: "Federal points calculator", href: "/visas/points-calculator", hint: "Estimate your skilled migration points" },
          { label: "Victorian points calculator", href: "/visas/victorian-points-calculator", hint: "Estimate Victoria ROI ranking points" },
          { label: "Invitation rounds", href: "/visas/invitation-rounds", hint: "Published SkillSelect results" },
        ],
      },
    ],
  },
  { label: "Scholarships", href: "/scholarships" },
  {
    label: "Tools",
    groups: [
      {
        heading: "Budget & planning",
        links: [
          { label: "Cost of living", href: "/cost-of-living", hint: "Monthly budgets by city" },
          { label: "Study cost calculator", href: "/cost-calculator", hint: "Estimate your total cost of study" },
        ],
      },
      {
        heading: "Academic tools",
        links: [
          { label: "WAM calculator", href: "/wam-calculator", hint: "Weighted Average Mark" },
          { label: "IELTS to PTE converter", href: "/ielts-pte-calculator", hint: "Compare English test scores" },
        ],
      },
    ],
  },
  {
    label: "Resources",
    groups: [
      {
        heading: "Guidance",
        links: [
          { label: "How-to guides", href: "/guides", hint: "Step-by-step information" },
        ],
      },
      {
        heading: "News & analysis",
        links: [
          { label: "Blog", href: "/blog", hint: "Analysis and longer reads" },
          { label: "Policy updates", href: "/updates", hint: "Find recent visa and policy changes" },
        ],
      },
    ],
  },
];

// py-3 keeps tap targets close to the ~44-48px minimum recommended for
// touch (20px line-height + 24px padding at text-sm, 24px + 24px at
// sm:text-base) instead of the ~32px it was before.
const linkClass =
  "rounded-md px-2 py-3 font-body text-sm sm:px-3 lg:px-2 xl:px-3 font-medium whitespace-nowrap text-ink/75 transition-colors duration-150 hover:text-ink sm:text-base";

function isLink(item: NavItem): item is NavLink {
  return "href" in item;
}

const currentClass = "bg-[#edf5ee] ring-1 ring-inset ring-status-open/20";

function matchesSection(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Top nav. Menus respond to genuine fine-pointer mouse hover, plus click,
 * touch and keyboard. A short mouse-leave delay bridges the gap to the panel;
 * keyboard focus within the open panel takes precedence.
 */
export function HeaderNav() {
  const [openLabel, setOpenLabel] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverSwitchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openMode = useRef<"hover" | "intent" | null>(null);
  const desktopButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuId = useId();
  const router = useRouter();
  const pathname = usePathname();
  // Use the first matching top-level group for URLs deliberately linked in
  // more than one group (for example, policy updates).
  const currentGroup = NAV.find((item) => isLink(item)
    ? matchesSection(pathname, item.href)
    : item.groups.some((group) => group.links.some((link) => matchesSection(pathname, link.href)))
  )?.label;

  function clearHoverClose() {
    if (hoverTimer.current !== null) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  }

  function clearHoverSwitch() {
    if (hoverSwitchTimer.current !== null) {
      clearTimeout(hoverSwitchTimer.current);
      hoverSwitchTimer.current = null;
    }
  }

  function close() {
    clearHoverClose();
    clearHoverSwitch();
    openMode.current = null;
    setOpenLabel(null);
  }

  function fineMouse(event: ReactPointerEvent<HTMLElement>) {
    return event.pointerType === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }

  function keyboardFocusInPanel() {
    const focused = document.activeElement;
    return focused instanceof HTMLElement &&
      focused.matches(":focus-visible") &&
      navRef.current?.contains(focused) &&
      focused.closest("[data-desktop-nav-panel]") !== null;
  }

  function actOnHover(event: ReactPointerEvent<HTMLElement>, action: () => void) {
    clearHoverClose();
    clearHoverSwitch();
    // The open panel sits directly below the entire nav. A pointer crossing
    // the lower half of another control may be heading for a panel link,
    // including when that control is a plain link (e.g. Scholarships).
    // Defer only these lower-edge transitions. Center-line movement is
    // immediate, and leaving the control or entering the panel cancels it.
    const rect = event.currentTarget.getBoundingClientRect();
    if (openLabel && event.clientY > rect.top + rect.height * 0.55) {
      hoverSwitchTimer.current = setTimeout(() => {
        hoverSwitchTimer.current = null;
        if (!keyboardFocusInPanel()) action();
      }, 150);
    } else action();
  }

  function openOnHover(event: ReactPointerEvent<HTMLElement>, label: string) {
    if (!fineMouse(event)) return;
    clearHoverClose();
    clearHoverSwitch();
    if (keyboardFocusInPanel() && openLabel !== label) return;
    if (openLabel === label) return;
    actOnHover(event, () => {
      openMode.current = "hover";
      setOpenLabel(label);
    });
  }

  function closeOnMouseLeave(event: ReactPointerEvent<HTMLElement>) {
    // Leave of the whole nav, not a single trigger: transiting through
    // another tab or its gap must not start closing the current panel.
    if (!fineMouse(event) || openLabel === "__mobile") return;
    clearHoverClose();
    clearHoverSwitch();
    hoverTimer.current = setTimeout(() => {
      hoverTimer.current = null;
      if (keyboardFocusInPanel()) return;
      close();
    }, 180);
  }

  function closeOnPlainLinkHover(event: ReactPointerEvent<HTMLElement>) {
    if (!fineMouse(event) || keyboardFocusInPanel()) return;
    actOnHover(event, close);
  }

  function toggleDesktop(label: string, detail: number) {
    clearHoverClose();
    clearHoverSwitch();
    // Clicking the menu already exposed by mouse hover confirms it open.
    // A second click, or keyboard activation of an open button, closes it.
    if (openLabel === label && !(detail > 0 && openMode.current === "hover")) {
      close();
    } else {
      openMode.current = "intent";
      setOpenLabel(label);
    }
  }

  useEffect(() => () => {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
    if (hoverSwitchTimer.current !== null) clearTimeout(hoverSwitchTimer.current);
  }, []);

  // Close on outside click / Escape.
  useEffect(() => {
    if (openLabel === null) return;
    function onPointerDown(e: PointerEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
        hoverTimer.current = null;
        if (hoverSwitchTimer.current !== null) clearTimeout(hoverSwitchTimer.current);
        hoverSwitchTimer.current = null;
        openMode.current = null;
        setOpenLabel(null);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
        hoverTimer.current = null;
        if (hoverSwitchTimer.current !== null) clearTimeout(hoverSwitchTimer.current);
        hoverSwitchTimer.current = null;
        openMode.current = null;
        setOpenLabel(null);
        if (openLabel === "__mobile") mobileButton.current?.focus();
        else desktopButtons.current[openLabel!]?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openLabel]);

  // One owner for the site-wide shortcut. Each SearchBar marks its input,
  // including both not-found pages which also have the site header.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>("[data-site-search-input]");
        if (input) input.focus();
        else router.push("/search");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return (
    <nav
      ref={navRef}
      aria-label="Main navigation"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
      onPointerEnter={(event) => { if (fineMouse(event)) clearHoverClose(); }}
      onPointerLeave={closeOnMouseLeave}
      className="flex shrink-0 items-center gap-x-1 lg:relative lg:gap-x-2 xl:gap-x-3"
    >
      {NAV.map((item) => {
        if (isLink(item)) {
          return (
            <Link prefetch={false}
              key={item.label}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={`hidden lg:block ${linkClass} ${currentGroup === item.label ? currentClass : ""}`}
              onClick={close}
              onPointerEnter={closeOnPlainLinkHover}
              onPointerLeave={clearHoverSwitch}
            >
              {item.label}
            </Link>
          );
        }

        const open = openLabel === item.label;
        const panelId = `${menuId}-${item.label.replace(/\W+/g, "-")}`;

        return (
          <div key={item.label} className="hidden lg:block">
            <button
              type="button"
              ref={(element) => { desktopButtons.current[item.label] = element; }}
              aria-expanded={open}
              aria-controls={panelId}
              onClick={(event) => toggleDesktop(item.label, event.detail)}
              onPointerEnter={(event) => openOnHover(event, item.label)}
              onPointerLeave={clearHoverSwitch}
              className={`${linkClass} inline-flex items-center gap-1 ${
                open ? "text-ink" : ""
              } ${currentGroup === item.label ? currentClass : ""}`}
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
              data-desktop-nav-panel
              hidden={!open}
              onPointerEnter={(event) => {
                if (fineMouse(event)) {
                  clearHoverClose();
                  clearHoverSwitch();
                }
              }}
              className="absolute inset-x-0 top-full z-30 pt-2"
            >
              <div className="grid max-h-[65vh] w-full grid-cols-2 gap-5 overflow-y-auto rounded-xl border border-line bg-paper p-5 shadow-xl shadow-ink/10">
                {item.groups.map((group) => (
                  <div key={group.heading} className={`min-w-0 ${group.wide ? "col-span-2" : ""}`}>
                    <p className="mb-2 border-b border-line px-2 pb-2 font-utility text-xs font-semibold uppercase tracking-wide text-slate">{group.heading}</p>
                    <ul className={group.wide ? "grid grid-cols-4 gap-1" : "space-y-1"}>
                      {group.links.map((child) => (
                        <li key={child.href}>
                          <Link prefetch={false} href={child.href} onClick={close}
                            aria-current={pathname === child.href ? "page" : undefined}
                            className={`block min-h-11 rounded-lg px-2 py-2.5 hover:bg-mist focus-visible:outline-2 focus-visible:outline-brand ${pathname === child.href ? currentClass : ""}`}>
                            <span className="block text-sm font-semibold text-ink">{child.label}</span>
                            {child.hint && <span className="mt-0.5 block text-xs leading-relaxed text-slate">{child.hint}</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      <Link prefetch={false}
        href="/search"
        onClick={close}
        onPointerEnter={closeOnPlainLinkHover}
        onPointerLeave={clearHoverSwitch}
        aria-label="Search"
        title="Search (⌘/Ctrl+K)"
        aria-current={pathname === "/search" ? "page" : undefined}
        className={`flex h-11 w-11 items-center justify-center rounded-md text-ink/75 transition-colors duration-150 hover:bg-ink/5 hover:text-ink ${pathname === "/search" ? currentClass : ""}`}
      >
        <SearchIcon className="h-[18px] w-[18px]" />
      </Link>
      <button
        ref={mobileButton}
        type="button"
        aria-label={openLabel === "__mobile" ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={openLabel === "__mobile"}
        aria-controls={`${menuId}-mobile`}
        onClick={() => {
          clearHoverClose();
          if (openLabel === "__mobile") close();
          else {
            openMode.current = "intent";
            setOpenLabel("__mobile");
          }
        }}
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
          <Link prefetch={false} key={item.href} href={item.href} onClick={close} aria-current={pathname === item.href ? "page" : undefined} className={`block min-h-11 border-b border-line rounded-md px-3 py-3 text-sm font-semibold text-ink ${currentGroup === item.label ? currentClass : ""}`}>{item.label}</Link>
        ) : (
          <details key={item.label} name={`${menuId}-mobile-group`} className="border-b border-line last:border-b-0">
            <summary className={`cursor-pointer rounded-md px-3 py-3 font-body text-sm font-semibold text-ink ${currentGroup === item.label ? currentClass : ""}`}>{item.label}</summary>
            <div className="space-y-3 px-2 pb-3">
              {item.groups.map((group) => (
                <div key={group.heading}>
                  <p className="px-2 pb-1 font-utility text-xs font-semibold uppercase tracking-wide text-slate">{group.heading}</p>
                  <ul>
                    {group.links.map((child) => (
                      <li key={child.href}>
                        <Link key={child.href} href={child.href} prefetch={false} onClick={close} aria-current={pathname === child.href ? "page" : undefined} className={`block min-h-11 rounded-md px-3 py-3 text-sm text-ink hover:bg-mist focus-visible:outline-2 focus-visible:outline-brand ${pathname === child.href ? currentClass : ""}`}>{child.label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </nav>
  );
}
