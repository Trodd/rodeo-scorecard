import { z } from "zod";
import superjson from "superjson";
import type { ScorecardDetail } from "../../helpers/scoring";

export const schema = z.object({ competitorId: z.string().min(1).max(100) });

export type InputType = z.infer<typeof schema>;

export type OutputType = ScorecardDetail;

export const postDeleteCompetitor = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/competitors/delete`, {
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