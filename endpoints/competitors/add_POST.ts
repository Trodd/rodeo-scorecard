import superjson from "superjson";
import { nanoid } from "nanoid";
import { db } from "../../helpers/db";
import { scorecardStore } from "../../helpers/scorecardStore";
import { schema, type OutputType } from "./add_POST.schema";

export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: parsed.error.issues[0]?.message ?? "Invalid input." }), { status: 400 });
    }
    const card = await scorecardStore.layout(parsed.data.scorecardId);
    if (!card) {
      return new Response(superjson.stringify({ error: "This scorecard no longer exists." }), { status: 404 });
    }
    // Keep only the info fields this scorecard has.
    const info: Record<string, string> = {};
    for (const field of card.fields) info[field.id] = parsed.data.info[field.id] ?? "";
    const competitorId = nanoid();
    await db
      .insertInto("competitors")
      .values({ id: competitorId, scorecardId: card.id, name: parsed.data.name, info })
      .execute();
    await db.updateTable("scorecards").set({ updatedAt: new Date() }).where("id", "=", card.id).execute();
    const detail = await scorecardStore.publish(card.id);
    if (!detail) throw new Error("Scorecard vanished after adding a driver");
    return new Response(superjson.stringify({ competitorId, detail } satisfies OutputType));
  } catch (error) {
    console.error("Could not add competitor", error);
    return new Response(superjson.stringify({ error: "Could not add the driver." }), { status: 500 });
  }
}