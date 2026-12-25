"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { cookieConsentStore, setStoredConsent } from "@/lib/cookie-consent";

/**
 * Shown on first visit until a choice is made — matches the claim already
 * made on /privacy ("shown on your first visit... before any non-essential
 * cookie is set"). Accept/decline are equal-weight buttons, no dark
 * pattern — declining is exactly as easy as accepting.
 *
 * BEFORE TURNING ADS ON: this banner is sufficient for analytics, but it is
 * not a Google-certified Consent Management Platform. Google requires ads
 * served to visitors in the EEA, UK and Switzerland to be gated by a certified CMP
 * integrated with the IAB Transparency & Consent Framework; this hand-rolled
 * banner is not one, and shipping AdSense behind it would put EEA/UK/Switzerland ad
 * serving out of policy. The site's traffic is overwhelmingly South Asian, so
 * the practical options at monetisation time are (a) adopt a certified CMP
 * such as Google's own Privacy & Messaging consent module, or (b) restrict ad
 * serving to other eligible regions traffic. See GROWTH_PLAN Phase 3.
 */
export function CookieConsentBanner() {
  const consent = useSyncExternalStore(
    cookieConsentStore.subscribe,
    cookieConsentStore.getSnapshot,
    cookieConsentStore.getServerSnapshot,
  );

  const ref = useRef<HTMLDivElement>(null);

  // Publish this bar's height as a CSS var so pages can reserve space for it
  // instead of letting it float over above-the-fold content until dismissed.
  useEffect(() => {
    if (consent !== null) {
      document.documentElement.style.setProperty("--cookie-banner-h", "0px");
      return;
    }
    const el = ref.current;
    if (!el) return;
    const update = () =>
      document.documentElement.style.setProperty(
        "--cookie-banner-h",
        `${el.offsetHeight}px`,
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [consent]);

  if (consent !== null) return null;

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-ink/10 bg-paper px-3 py-2.5 sm:px-6 sm:py-4 shadow-[0_-4px_16px_rgba(27,42,74,0.08)]"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 sm:gap-4">
        <p className="font-body text-sm text-slate">
          Essential cookies keep the site working. Analytics are optional.{" "}
          <Link prefetch={false} href="/privacy" className="text-status-open underline underline-offset-2">
            Privacy policy
          </Link>
        </p>
        <div className="grid w-full grid-cols-2 items-center gap-2 sm:flex sm:w-auto sm:shrink-0">
          <button
            type="button"
            onClick={() => setStoredConsent("declined")}
            className="min-h-11 rounded-lg border border-ink/15 px-4 py-1.5 sm:py-2 font-body text-sm font-medium text-ink transition-colors duration-150 hover:border-ink/30"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => setStoredConsent("accepted")}
            className="min-h-11 rounded-lg bg-ink px-4 py-1.5 sm:py-2 font-body text-sm font-medium text-paper transition-opacity duration-150 hover:opacity-90"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
