"use client";

import { useEffect } from "react";
import { cookieConsentStore } from "@/lib/cookie-consent";

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  [key: `ga-disable-${string}`]: boolean | undefined;
};

/**
 * Basic Google consent mode: do not load GA4 or send measurement until
 * analytics has been accepted. Use the ordinary vendor endpoint so browser
 * privacy controls remain effective. Advertising consent is always denied.
 */
export function Analytics() {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  useEffect(() => {
    if (!measurementId || !/^G-[A-Z0-9]+$/.test(measurementId)) return;
    const w = window as unknown as AnalyticsWindow;
    const disabledKey = `ga-disable-${measurementId}` as const;

    const sync = () => {
      const accepted = cookieConsentStore.getSnapshot() === "accepted";
      // Apply synchronously on a preference change, before any queued event.
      w[disabledKey] = !accepted;

      if (!accepted) {
        if (typeof w.gtag === "function") {
          w.gtag("consent", "update", {
            analytics_storage: "denied",
            ad_storage: "denied",
            ad_user_data: "denied",
            ad_personalization: "denied",
          });
        }
        return;
      }

      if (document.getElementById("wta-ga4")) {
        w.gtag?.("consent", "update", {
          analytics_storage: "granted",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
        return;
      }

      w.dataLayer = w.dataLayer || [];
      w.gtag = function () {
        // Use the Google tag's canonical arguments object for queued commands.
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
      w.gtag("consent", "default", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      w.gtag("consent", "update", { analytics_storage: "granted" });
      w.gtag("js", new Date());
      w.gtag("config", measurementId, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });

      const tag = document.createElement("script");
      tag.id = "wta-ga4";
      tag.async = true;
      tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      document.head.appendChild(tag);
    };

    sync();
    return cookieConsentStore.subscribe(sync);
  }, [measurementId]);

  return null;
}
