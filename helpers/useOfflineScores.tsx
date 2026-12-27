import { useSyncExternalStore } from "react";
import { offlineScores } from "./offlineScores";

/** The taps waiting on this phone, and whether it has signal. */
export function useOfflineScores() {
  return useSyncExternalStore(offlineScores.subscribe, offlineScores.getSnapshot, offlineScores.getSnapshot);
}
