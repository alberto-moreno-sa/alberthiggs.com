import type { ReactNode } from "react";

export const ViewerNote = ({ children }: { children: ReactNode }) => (
  <p className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center font-mono text-xs uppercase tracking-[0.14em] text-text-muted">
    <span className="rounded bg-[#05070a]/85 px-3 py-2">{children}</span>
  </p>
);
