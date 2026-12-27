import { createToken } from "@floot/realtime";
import superjson from "superjson";

// The app has no sign-in: every phone may watch every scorecard (the same as the
// shared computer app it replaces). Each connection gets its own random id.
const json = (data: unknown, status = 200) =>
  new Response(superjson.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export async function handle(request: Request) {
  const userId = "judge-" + crypto.randomUUID();
  const channels: string[] = ["q:scorecard:*", "q:scorecards:*"];

  const result = await createToken({ userId, channels, ttlSeconds: 3600 });
  if (!result.ok) {
    return json({ error: result.error.message }, 500);
  }
  return json({ token: result.token, wssEndpoint: result.wssEndpoint, userId });
}