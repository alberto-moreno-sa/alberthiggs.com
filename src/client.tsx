import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { StartClient } from "@tanstack/react-start/client";
import { isLegacyBrowser } from "~/lib/legacyGate";

/**
 * The client entry, replacing Start's default — which is these same three
 * calls — for one reason: a browser below the floor must not hydrate.
 *
 * The server's HTML is complete and readable on its own. Hydrating it in a
 * browser the bundle was not built for is what turns it into a blank page:
 * React 19 answers an error thrown during hydration by discarding the
 * document and rendering from scratch, and that render throws too. The gate
 * script (lib/legacyGate.ts) has already marked such a browser on `<html>`
 * before anything was painted; here it means leaving the page as it came.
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
