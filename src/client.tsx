import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { StartClient } from "@tanstack/react-start/client";
import { isLegacyBrowser } from "~/lib/legacyGate";

/**
 * Unsupported browsers keep the server's HTML: React 19 blanks the page when
 * hydration throws.
 */
if (!isLegacyBrowser()) {
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <StartClient />
      </StrictMode>,
    );
  });
}
