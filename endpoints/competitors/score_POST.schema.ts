import { z } from "zod";
import superjson from "superjson";
import type { ScorecardDetail } from "../../helpers/scoring";

const id = z.string().min(1).max(200);

export const changeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("checklist"), categoryId: id, itemId: id, checked: z.boolean() }),
  z.object({ kind: z.literal("checkoff"), categoryId: id, checked: z.boolean() }),
  z.object({ kind: z.literal("points"), categoryId: id, partId: id, value: z.union([z.number().finite(), z.literal("")]) }),
]);

export const schema = z.object({ competitorId: id, change: changeSchema });

export type InputType = z.infer<typeof schema>;
export type ScoreChange = z.infer<typeof changeSchema>;

export type OutputType = ScorecardDetail;

export const postScore = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/competitors/score`, {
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