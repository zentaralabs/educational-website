"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { cookieConsentStore } from "@/lib/cookie-consent";
import { safeAnalyticsPage } from "@/lib/analytics-privacy";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [key: `ga-disable-${string}`]: boolean | undefined;
};

const denied = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
};

export function Analytics() {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const pathname = usePathname();
  const search = useSearchParams();
  const lastPage = useRef<string | null>(null);
  const enabled = useRef(false);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_GA_PRIVACY_READY !== "true" || !measurementId || !/^G-[A-Z0-9]+$/.test(measurementId)) return;
    const w = window as unknown as AnalyticsWindow;
    const disabledKey = `ga-disable-${measurementId}` as const;

    const sync = () => {
      const page = safeAnalyticsPage(window.location);
      const accepted = cookieConsentStore.getSnapshot() === "accepted";
      // Disable collection on any sensitive route or preference change.
      w[disabledKey] = !accepted || !page;

      if (!accepted || !page) {
        if (!page) lastPage.current = null;
        if (enabled.current) w.gtag?.("consent", "update", denied);
        enabled.current = false;
        return;
      }

      const isNewTag = !document.getElementById("wta-ga4");
      if (isNewTag) {
        w.dataLayer = w.dataLayer || [];
        w.gtag = function () {
          // eslint-disable-next-line prefer-rest-params
          w.dataLayer!.push(arguments);
        };
        w.gtag("consent", "default", denied);
        w.gtag("consent", "update", { ...denied, analytics_storage: "granted" });
        w.gtag("set", page);
        w.gtag("js", new Date());
        w.gtag("config", measurementId, {
          send_page_view: false,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          ...page,
        });

        const tag = document.createElement("script");
        tag.id = "wta-ga4";
        tag.async = true;
        tag.referrerPolicy = "no-referrer";
        tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
        document.head.appendChild(tag);
      } else if (!enabled.current) {
        w.gtag?.("consent", "update", { ...denied, analytics_storage: "granted" });
      }
      enabled.current = true;

      // Set safe shared defaults before sending explicit page_view.
      w.gtag?.("set", page);
      const key = window.location.pathname;
      if (lastPage.current !== key) {
        // Keep destination-level defaults current for consented automatic
        // session events; update merges without an implicit page_view.
        if (!isNewTag) w.gtag?.("config", measurementId, { update: true, send_page_view: false, ...page });
        lastPage.current = key;
        w.gtag?.("event", "page_view", { ...page, send_to: measurementId });
      }
    };

    sync();
    const unsubscribe = cookieConsentStore.subscribe(sync);
    // App Router query changes are observed by useSearchParams; fragments
    // and history traversal can also happen outside a React route change.
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      unsubscribe();
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [measurementId, pathname, search]);

  return null;
}
