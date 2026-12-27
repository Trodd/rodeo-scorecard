import { useSyncExternalStore } from "react";

// "Desktop" means a mouse or trackpad, not a wide screen: phones and tablets are touch-first,
// and a computer keeps the editor even when its window is made narrow (so no unsaved edits are lost).
const QUERY = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const getSnapshot = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(QUERY).matches : true);

/** True on a computer (mouse or trackpad), false on phones and tablets. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}
