import superjson from "superjson";
import { judgeSession } from "../helpers/judgeSession";

// Every endpoint needs the judge PIN, except the ones that set, check or enter it.
export const except = ["auth/*"];

export async function before(request: Request) {
  const { unlocked } = await judgeSession.status(request);
  if (!unlocked) {
    return new Response(superjson.stringify({ error: "Enter the judge PIN to continue." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
}