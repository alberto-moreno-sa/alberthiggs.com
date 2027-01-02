import { Component, type ReactNode } from "react";
import { ciudadStore } from "@alberthiggs/ciudad-viewer";

/** A failed canvas falls back to the still, not to the root error page. */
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
