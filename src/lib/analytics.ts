/**
 * Page views for GA4, through the gtag the shell loads (GoogleAnalytics.tsx).
 * Nothing on the page fires events of its own.
 */

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
    dataLayer: unknown[];
  }
}

const isAvailable = (): boolean =>
  typeof window !== "undefined" && typeof window.gtag === "function";

export const trackPageView = (trackingId: string, path: string) => {
  if (!isAvailable()) return;
  window.gtag("config", trackingId, { page_path: path });
};
