import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  id: z.string().min(1).max(100),
  /** true: delete a layout. Without it only events can be deleted, so an event delete never removes a layout. */
  layout: z.boolean().optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = { ok: true };

export const postDeleteScorecard = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/scorecards/delete`, {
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