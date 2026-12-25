"use client";

import { useSyncExternalStore } from "react";
import { cookieConsentStore, setStoredConsent } from "@/lib/cookie-consent";

export function CookiePreferenceControls() {
  const consent = useSyncExternalStore(
    cookieConsentStore.subscribe,
    cookieConsentStore.getSnapshot,
    cookieConsentStore.getServerSnapshot,
  );

  return (
    <div id="cookie-preferences" className="not-prose scroll-mt-24 rounded-lg border border-line bg-mist/30 p-4">
      <h3 className="text-base font-semibold text-ink">Analytics preferences</h3>
      <p aria-live="polite" className="mt-2 text-sm text-slate">
        Current choice: {consent === "accepted" ? "Analytics allowed" : consent === "declined" ? "Analytics declined" : "No choice saved; analytics off"}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setStoredConsent("declined")}
          className="min-h-11 rounded-lg border border-line bg-paper px-4 py-2 text-sm font-semibold text-ink">
          Decline analytics
        </button>
        <button type="button" onClick={() => setStoredConsent("accepted")}
          className="min-h-11 rounded-lg border border-line bg-paper px-4 py-2 text-sm font-semibold text-ink">
          Allow analytics
        </button>
      </div>
    </div>
  );
}
