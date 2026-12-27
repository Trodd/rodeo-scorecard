import { useLiveQuery } from "../components/FlootRealtimeProvider";
import { getScorecard } from "../endpoints/scorecards/get_GET.schema";

/** One scorecard with its drivers. The backend pushes every change, so all judges see the same scores. */
export function useScorecard(scorecardId: string) {
  return useLiveQuery({
    queryKey: ["scorecard", scorecardId],
    queryFn: () => getScorecard({ id: scorecardId }),
    enabled: Boolean(scorecardId),
  });
}