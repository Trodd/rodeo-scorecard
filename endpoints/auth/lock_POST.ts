import superjson from "superjson";
import { judgeSession } from "../../helpers/judgeSession";
import type { OutputType } from "./lock_POST.schema";

// Locks this phone again: it has to type the PIN next time.
export async function handle(request: Request) {
  return new Response(superjson.stringify({ unlocked: false } satisfies OutputType), {
    headers: { "Set-Cookie": judgeSession.lockCookie(), "Cache-Control": "no-store" },
  });
}