import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ pin: z.string().min(1, { error: "Enter the PIN." }).max(64) });

export type InputType = z.infer<typeof schema>;

export type OutputType = { unlocked: true };

export const postUnlock = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/auth/unlock`, {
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