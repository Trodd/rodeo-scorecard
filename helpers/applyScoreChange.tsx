import type { Competitor, ScorecardLayout } from "./scoring";
import type { ScoreChange } from "../endpoints/competitors/score_POST.schema";

/** The same change the backend makes, applied on the phone so a tap shows at once. */
export function applyScoreChange(card: ScorecardLayout, competitor: Competitor, change: ScoreChange): Competitor {
  if (change.kind === "checkoff") {
    return { ...competitor, checks: { ...competitor.checks, [change.categoryId]: change.checked } };
  }
  if (change.kind === "points") {
    return { ...competitor, scores: { ...competitor.scores, [change.partId]: change.value } };
  }
  const category = card.categories.find((entry) => entry.id === change.categoryId);
  const group = category?.checklistGroups?.find((entry) => entry.items.some((item) => item.id === change.itemId));
  const values = { ...(competitor.checklistChecks[change.categoryId] ?? {}), [change.itemId]: change.checked };
  if (change.checked && group?.pickOne) {
    for (const item of group.items) if (item.id !== change.itemId) values[item.id] = false;
  }
  return { ...competitor, checklistChecks: { ...competitor.checklistChecks, [change.categoryId]: values } };
}