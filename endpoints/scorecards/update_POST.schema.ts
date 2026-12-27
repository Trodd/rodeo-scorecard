import { z } from "zod";
import superjson from "superjson";
import type { ScorecardDetail } from "../../helpers/scoring";

const id = z.string().trim().min(1).max(100);
const name = (what: string, max = 120) => z.string().trim().min(1, { error: `Every ${what} needs a name.` }).max(max);
const points = z.number().finite().min(-100000).max(100000);
const optionalText = (max: number) => z.string().max(max).optional();

const uniqueIds = (list: { id: string }[]) => new Set(list.map((entry) => entry.id)).size === list.length;

const item = z.object({ id, name: name("checkbox", 200), points: points.nullable().optional() });
const group = z.object({
  id,
  name: z.string().trim().max(120),
  pickOne: z.boolean().optional(),
  items: z.array(item).max(100),
});
const part = z.object({ id, name: name("score box"), max: points });
const category = z.object({
  id,
  name: name("section"),
  max: points.optional(),
  presetPoints: points.optional(),
  instructions: optionalText(2000),
  limitedBy: z.string().max(100).optional(),
  parts: z.array(part).max(50).optional(),
  checklistGroups: z.array(group).max(60).optional(),
});

export const layoutSchema = z.object({
  title: z.string().trim().min(1, { error: "Give the event a name." }).max(120),
  competitorLabel: z.string().trim().min(1, { error: "Say who is being scored, for example Driver." }).max(40),
  scoringMode: z.enum(["points", "penalties"]),
  scoreEntryMode: z.enum(["points", "checkoffs"]),
  startingScore: points,
  pointUnit: z.string().trim().max(20).nullable(),
  instructions: z.string().max(2000),
  fields: z.array(z.object({ id, name: name("info field", 60) })).max(30).refine(uniqueIds, { error: "Two info fields share an id." }),
  categories: z.array(category).max(30).refine(uniqueIds, { error: "Two sections share an id." }),
});

export const schema = z.object({
  id,
  /** The layoutVersion the phone started editing from; the save is refused if someone else saved since. */
  expectedVersion: z.number().int().min(0),
  layout: layoutSchema,
});

export type InputType = z.infer<typeof schema>;
export type LayoutInput = z.infer<typeof layoutSchema>;

export type OutputType = ScorecardDetail;

export const postUpdateScorecard = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/scorecards/update`, {
    method: "POST",
    body: superjson.stringify(validated),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  return superjson.parse<OutputType>(await result.text());
};