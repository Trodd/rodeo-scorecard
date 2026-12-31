import superjson from "superjson";
import { invalidateQuery } from "@floot/realtime";
import { db } from "../../helpers/db";
import { schema, type OutputType } from "./delete_POST.schema";

// Deletes an event and its drivers, or (with layout: true) a layout.
// Events already started from a layout are separate copies and are not touched.
export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: "Missing scorecard id." }), { status: 400 });
    }
    const layout = parsed.data.layout === true;
    const removed = await db
      .deleteFrom("scorecards")
      .where("id", "=", parsed.data.id)
      .where("isTemplate", "=", layout)
      .executeTakeFirst();
    if (Number(removed.numDeletedRows) === 0) {
      return new Response(
        superjson.stringify({ error: layout ? "That layout was not found. It may already be deleted." : "That event was not found, or it is a layout." }),
        { status: 404 },
      );
    }
    await invalidateQuery(["scorecards", "all"]);
    await invalidateQuery(["scorecard", parsed.data.id]);
    return new Response(superjson.stringify({ ok: true } satisfies OutputType));
  } catch (error) {
    console.error("Could not delete scorecard", error);
    return new Response(superjson.stringify({ error: "Could not delete it. Try again." }), { status: 500 });
  }
}