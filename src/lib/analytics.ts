import { cookieConsentStore } from "@/lib/cookie-consent";
import { safeAnalyticsEvent, safeAnalyticsPage } from "@/lib/analytics-privacy";

type EventParams = Record<string, string | number | boolean | undefined>;
type Gtag = (...args: unknown[]) => void;

export function trackEvent(name: string, params?: EventParams) {
  if (typeof window === "undefined" || cookieConsentStore.getSnapshot() !== "accepted") return;
  const page = safeAnalyticsPage(window.location);
  const event = safeAnalyticsEvent(name, params);
  if (!page || !event) return;
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const w = window as unknown as { gtag?: Gtag; [key: `ga-disable-${string}`]: boolean | undefined };
  if (process.env.NEXT_PUBLIC_GA_PRIVACY_READY !== "true" || !id || w[`ga-disable-${id}`] || typeof w.gtag !== "function") return;
  w.gtag("event", name, { ...event, ...page, send_to: id });
}
