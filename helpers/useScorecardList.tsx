import { useLiveQuery } from "../components/FlootRealtimeProvider";
import { getScorecardList } from "../endpoints/scorecards/list_GET.schema";

export const scorecardListKey = ["scorecards", "all"] as const;

/** Every event and template, kept current on every phone. */
export function useScorecardList() {
  return useLiveQuery({ queryKey: scorecardListKey, queryFn: () => getScorecardList() });
}