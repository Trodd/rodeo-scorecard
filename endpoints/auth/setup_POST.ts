import superjson from "superjson";
import { judgeSession } from "../../helpers/judgeSession";
import { schema, type OutputType } from "./setup_POST.schema";

// Sets the first judge PIN. Works only while the app has no PIN yet.
export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: parsed.error.issues[0]?.message ?? "Choose a PIN." }), { status: 400 });
    }
    if (!(await judgeSession.setFirstPin(parsed.data.pin))) {
      return new Response(superjson.stringify({ error: "A PIN has already been set. Enter it to continue." }), { status: 409 });
    }
    return new Response(superjson.stringify({ unlocked: true } satisfies OutputType), {
      headers: { "Set-Cookie": await judgeSession.unlockCookie(), "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Could not set the PIN", error);
    return new Response(superjson.stringify({ error: "Could not save the PIN. Try again." }), { status: 500 });
  }
}