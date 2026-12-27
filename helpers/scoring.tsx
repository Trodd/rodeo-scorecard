// Scorecard shapes and score math, shared by the screens and the backend.
// Ported from the original Rodeo Scorecard app so totals match it exactly.

export type InfoField = { id: string; name: string };
export type ChecklistItem = { id: string; name: string; points?: number | null };
export type ChecklistGroup = { id: string; name: string; pickOne?: boolean; items: ChecklistItem[] };
export type ScorePart = { id: string; name: string; max: number };
export type Category = {
  id: string;
  name: string;
  max?: number;
  presetPoints?: number;
  instructions?: string;
  limitedBy?: string;
  parts?: ScorePart[];
  checklistGroups?: ChecklistGroup[];
};

export type ScorecardLayout = {
  id: string;
  title: string;
  eventName: string;
  competitorLabel: string;
  scoringMode: "points" | "penalties";
  scoreEntryMode: "points" | "checkoffs";
  startingScore: number;
  pointUnit: string | null;
  instructions: string;
  fields: InfoField[];
  categories: Category[];
  isTemplate: boolean;
  updatedAt: string;
  /** Goes up by one each time the layout (not the scores) is saved. */
  layoutVersion: number;
};

export type Competitor = {
  id: string;
  name: string;
  info: Record<string, string>;
  scores: Record<string, number | "">;
  checks: Record<string, boolean>;
  checklistChecks: Record<string, Record<string, boolean>>;
  updatedAt: string;
};

export type ScorecardDetail = { scorecard: ScorecardLayout; competitors: Competitor[] };

function partsFor(category: Category): ScorePart[] {
  return Array.isArray(category.parts) && category.parts.length
    ? category.parts
    : [{ id: category.id, name: "Score", max: Number(category.max) || 0 }];
}

function checklistItems(category: Category): ChecklistItem[] {
  return (category.checklistGroups ?? []).flatMap((group) => group.items ?? []);
}

function checkoffPoints(category: Category): number {
  return Number(category.presetPoints == null ? category.max : category.presetPoints) || 0;
}

function hasOwnPoints(item: ChecklistItem): boolean {
  return item.points != null && Number.isFinite(Number(item.points));
}

function itemPoints(category: Category, item: ChecklistItem): number {
  return hasOwnPoints(item) ? Number(item.points) : checkoffPoints(category);
}

function scoreValue(competitor: Competitor, part: ScorePart): number {
  const value = Number(competitor.scores?.[part.id]);
  return Number.isFinite(value) ? value : 0;
}

function sectionScore(card: ScorecardLayout, competitor: Competitor, category: Category): number {
  if (card.scoreEntryMode === "checkoffs") {
    const items = checklistItems(category);
    if (items.length) {
      const checks = competitor.checklistChecks?.[category.id];
      const earned = items.reduce((sum, item) => sum + (checks?.[item.id] ? itemPoints(category, item) : 0), 0);
      const limit = category.limitedBy ? card.categories.find((entry) => entry.id === category.limitedBy) : undefined;
      // Deductions limited by another section can never take away more than that section earned.
      return limit && limit !== category && !limit.limitedBy
        ? Math.max(earned, -sectionScore(card, competitor, limit))
        : earned;
    }
    return competitor.checks?.[category.id] ? checkoffPoints(category) : 0;
  }
  return partsFor(category).reduce((sum, part) => sum + scoreValue(competitor, part), 0);
}

function total(card: ScorecardLayout, competitor: Competitor): number {
  return card.categories.reduce(
    (sum, category) => sum + sectionScore(card, competitor, category),
    Number(card.startingScore) || 0,
  );
}

function ranked(card: ScorecardLayout, competitors: Competitor[]): Competitor[] {
  return competitors
    .map((competitor) => ({ competitor, score: total(card, competitor) }))
    .sort((a, b) => (card.scoringMode === "penalties" ? a.score - b.score : b.score - a.score))
    .map((entry) => entry.competitor);
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : String(Number(score.toFixed(2)));
}

function pointsLabel(card: ScorecardLayout, points: number): string {
  const amount = formatScore(Math.abs(points));
  if (card.pointUnit) return (points < 0 ? "−" : "+") + amount + " " + card.pointUnit;
  return (points < 0 ? "−" : "") + amount + " pts";
}

/** Fields like "Time on course" belong to one driver and are never pre-filled from the last one. */
function isPersonalField(field: InfoField): boolean {
  return /time|number|\bno\b|#|score|name/i.test(field.name);
}

/** The info field used for the truck / vehicle filter, and the one for location. */
function filterField(card: ScorecardLayout, kind: "truck" | "location"): InfoField | undefined {
  const pattern = kind === "truck" ? /truck|unit|vehicle/i : /location/i;
  return card.fields.find((field) => field.id === kind) ?? card.fields.find((field) => pattern.test(field.name));
}

export const scoring = {
  partsFor,
  checklistItems,
  checkoffPoints,
  hasOwnPoints,
  itemPoints,
  sectionScore,
  total,
  ranked,
  formatScore,
  pointsLabel,
  isPersonalField,
  filterField,
};