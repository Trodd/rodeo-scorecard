import { z } from "zod";
import superjson from "superjson";
import { pinSchema } from "./setup_POST.schema";

export const schema = z.object({ currentPin: z.string().min(1, { error: "Enter the current PIN." }).max(64), newPin: pinSchema });

export type InputType = z.infer<typeof schema>;

export type OutputType = { unlocked: true };

export const postChangePin = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const validated = schema.parse(body);
  const result = await fetch(`/_api/auth/change`, {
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