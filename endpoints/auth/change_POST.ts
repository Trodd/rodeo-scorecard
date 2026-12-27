import superjson from "superjson";
import { judgeSession } from "../../helpers/judgeSession";
import { schema, type OutputType } from "./change_POST.schema";

// Changes the PIN. Needs the current PIN; every other phone is signed out.
export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: parsed.error.issues[0]?.message ?? "Check the PINs." }), { status: 400 });
    }
    if (await judgeSession.tooManyFailures(request)) {
      return new Response(superjson.stringify({ error: `Too many wrong PINs. Wait ${judgeSession.waitMinutes} minutes and try again.` }), { status: 429 });
    }
    if (!(await judgeSession.pinMatches(parsed.data.currentPin))) {
      await judgeSession.recordFailure(request);
      return new Response(superjson.stringify({ error: "The current PIN is not right." }), { status: 401 });
    }
    await judgeSession.clearFailures(request);
    await judgeSession.changePin(parsed.data.newPin);
    return new Response(superjson.stringify({ unlocked: true } satisfies OutputType), {
      headers: { "Set-Cookie": await judgeSession.unlockCookie(), "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Could not change the PIN", error);
    return new Response(superjson.stringify({ error: "Could not change the PIN. Try again." }), { status: 500 });
  }
}