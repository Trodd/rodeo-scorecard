import type { ReactNode } from "react";
import { useIsDesktop } from "./useIsDesktop";

/** Shows its children on computers only (see useIsDesktop). */
export function DesktopOnly({ children }: { children: ReactNode }) {
  return useIsDesktop() ? <>{children}</> : null;
}
