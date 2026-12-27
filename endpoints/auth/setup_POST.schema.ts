import { z } from "zod";
import superjson from "superjson";

export const pinSchema = z
  .string()
  .trim()
  .min(4, { error: "Use at least 4 characters." })
  .max(32, { error: "Use 32 characters or fewer." });

export const schema = z.object({ pin: pinSchema });

export type InputType = z.infer<typeof schema>;

export type OutputType = { unlocked: true };

export const postSetupPin = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/auth/setup`, {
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