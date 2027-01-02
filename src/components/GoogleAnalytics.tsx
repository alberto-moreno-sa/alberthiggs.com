import { useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { trackPageView } from "~/lib/analytics";

const GA_ID_PATTERN = /^(G|UA)-[A-Z0-9-]+$/i;

export const GoogleAnalytics = ({
  gaTrackingId,
}: {
  gaTrackingId?: string;
}) => {
  const location = useLocation();
  const [loaded, setLoaded] = useState(false);

  const safeId =
    gaTrackingId && GA_ID_PATTERN.test(gaTrackingId) ? gaTrackingId : null;

  useEffect(() => {
    if (!safeId || loaded) return;

    const load = () => {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      // trackPageView sends them, the first one too.
      window.gtag("config", safeId, { send_page_view: false });

      const script = document.createElement("script");
      script.src = `https://www.googletagmanager.com/gtag/js?id=${safeId}`;
      script.async = true;
      document.head.appendChild(script);

      setLoaded(true);
    };

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(load);
    } else {
      setTimeout(load, 2000);
    }
  }, [safeId, loaded]);

  // `href`, not `pathname + search`: TanStack parses `search` into an object.
  useEffect(() => {
    if (safeId && loaded) {
      trackPageView(safeId, location.href);
    }
  }, [safeId, loaded, location]);

  return null;
};
