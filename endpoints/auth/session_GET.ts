import superjson from "superjson";
import { judgeSession } from "../../helpers/judgeSession";
import type { OutputType } from "./session_GET.schema";

export async function handle(request: Request) {
  try {
    const status = await judgeSession.status(request);
    return new Response(superjson.stringify(status satisfies OutputType), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not check the judge PIN", error);
    return new Response(superjson.stringify({ error: "Could not reach the server. Check the internet connection." }), { status: 500 });
  }
}