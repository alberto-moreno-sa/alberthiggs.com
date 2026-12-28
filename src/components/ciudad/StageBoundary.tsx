import { Component, type ReactNode } from "react";
import { ciudadStore } from "@alberthiggs/ciudad-viewer";

/**
 * Keeps a broken stage from taking the page with it.
 *
 * Suspense does not catch errors. Without this, a canvas chunk that 404s after
 * a deploy, or a renderer that throws on a GPU the probe misjudged, would
 * unwind to the root errorComponent and replace the server-rendered copy with
 * a 500 screen. Here it logs, marks the stage as lost, and the card stays.
 */
export class StageBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[ciudad] stage failed, staying on the card:", error);
    ciudadStore.setLoad({ lost: true });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
