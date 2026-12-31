import { z } from "zod";
import superjson from "superjson";

/** templateId "empty" (with asLayout) starts a layout with no sections. */
export const EMPTY_LAYOUT_ID = "empty";

export const schema = z.object({
  templateId: z.string().min(1).max(100),
  title: z.string().trim().min(1, { error: "Give it a name." }).max(120),
  /** true: make a new layout (a blank score sheet to edit and start events from) instead of an event. */
  asLayout: z.boolean().optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = { id: string };

export const postCreateScorecard = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/scorecards/create`, {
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