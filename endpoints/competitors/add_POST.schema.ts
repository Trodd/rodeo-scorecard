import { z } from "zod";
import superjson from "superjson";
import type { ScorecardDetail } from "../../helpers/scoring";

export const schema = z.object({
  scorecardId: z.string().min(1).max(100),
  name: z.string().trim().min(1, { error: "Enter a name." }).max(120),
  info: z.record(z.string().max(100), z.string().trim().max(300)),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = { competitorId: string; detail: ScorecardDetail };

export const postAddCompetitor = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/competitors/add`, {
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