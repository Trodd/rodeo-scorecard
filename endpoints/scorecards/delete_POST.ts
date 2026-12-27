import superjson from "superjson";
import { invalidateQuery } from "@floot/realtime";
import { db } from "../../helpers/db";
import { schema, type OutputType } from "./delete_POST.schema";

// Deletes an event and its drivers. Templates cannot be deleted from the app.
export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: "Missing scorecard id." }), { status: 400 });
    }
    const removed = await db
      .deleteFrom("scorecards")
      .where("id", "=", parsed.data.id)
      .where("isTemplate", "=", false)
      .executeTakeFirst();
    if (Number(removed.numDeletedRows) === 0) {
      return new Response(superjson.stringify({ error: "That event was not found, or it is a template." }), { status: 404 });
    }
    await invalidateQuery(["scorecards", "all"]);
    await invalidateQuery(["scorecard", parsed.data.id]);
    return new Response(superjson.stringify({ ok: true } satisfies OutputType));
  } catch (error) {
    console.error("Could not delete scorecard", error);
    return new Response(superjson.stringify({ error: "Could not delete the event." }), { status: 500 });
  }
}