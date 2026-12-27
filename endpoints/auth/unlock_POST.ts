import superjson from "superjson";
import { judgeSession } from "../../helpers/judgeSession";
import { schema, type OutputType } from "./unlock_POST.schema";

export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: "Enter the PIN." }), { status: 400 });
    }
    if (await judgeSession.tooManyFailures(request)) {
      return new Response(superjson.stringify({ error: `Too many wrong PINs. Wait ${judgeSession.waitMinutes} minutes and try again.` }), { status: 429 });
    }
    if (!(await judgeSession.pinMatches(parsed.data.pin))) {
      await judgeSession.recordFailure(request);
      return new Response(superjson.stringify({ error: "That PIN is not right." }), { status: 401 });
    }
    await judgeSession.clearFailures(request);
    return new Response(superjson.stringify({ unlocked: true } satisfies OutputType), {
      headers: { "Set-Cookie": await judgeSession.unlockCookie(), "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Could not unlock", error);
    return new Response(superjson.stringify({ error: "Could not check the PIN. Try again." }), { status: 500 });
  }
}