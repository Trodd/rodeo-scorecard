import { z } from "zod";
import superjson from "superjson";
import type { ScorecardDetail } from "../../helpers/scoring";

export const schema = z.object({ id: z.string().min(1).max(100) });

export type InputType = z.infer<typeof schema>;

export type OutputType = ScorecardDetail;

export const getScorecard = async (params: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(params);
  const query = new URLSearchParams({ id: validated.id });
  const result = await fetch(`/_api/scorecards/get?${query.toString()}`, { method: "GET", ...init });
  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  return superjson.parse<OutputType>(await result.text());
};