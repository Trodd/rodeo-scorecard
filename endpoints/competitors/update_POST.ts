import superjson from "superjson";
import { db } from "../../helpers/db";
import { scorecardStore } from "../../helpers/scorecardStore";
import { schema, type OutputType } from "./update_POST.schema";

export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: parsed.error.issues[0]?.message ?? "Invalid input." }), { status: 400 });
    }
    const row = await db
      .selectFrom("competitors")
      .select(["scorecardId"])
      .where("id", "=", parsed.data.competitorId)
      .executeTakeFirst();
    if (!row) {
      return new Response(superjson.stringify({ error: "This driver was removed." }), { status: 404 });
    }
    const card = await scorecardStore.layout(row.scorecardId);
    if (!card) {
      return new Response(superjson.stringify({ error: "This scorecard no longer exists." }), { status: 404 });
    }
    const info: Record<string, string> = {};
    for (const field of card.fields) info[field.id] = parsed.data.info[field.id] ?? "";
    await db
      .updateTable("competitors")
      .set({ name: parsed.data.name, info, updatedAt: new Date() })
      .where("id", "=", parsed.data.competitorId)
      .execute();
    const detail = await scorecardStore.publish(card.id);
    if (!detail) throw new Error("Scorecard vanished after editing a driver");
    return new Response(superjson.stringify(detail satisfies OutputType));
  } catch (error) {
    console.error("Could not update competitor", error);
    return new Response(superjson.stringify({ error: "Could not save the driver." }), { status: 500 });
  }
}