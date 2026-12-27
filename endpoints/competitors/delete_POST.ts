import superjson from "superjson";
import { db } from "../../helpers/db";
import { scorecardStore } from "../../helpers/scorecardStore";
import { schema, type OutputType } from "./delete_POST.schema";

export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: "Missing driver id." }), { status: 400 });
    }
    const row = await db
      .deleteFrom("competitors")
      .where("id", "=", parsed.data.competitorId)
      .returning(["scorecardId"])
      .executeTakeFirst();
    if (!row) {
      return new Response(superjson.stringify({ error: "This driver was already removed." }), { status: 404 });
    }
    const detail = await scorecardStore.publish(row.scorecardId);
    if (!detail) throw new Error("Scorecard vanished after removing a driver");
    return new Response(superjson.stringify(detail satisfies OutputType));
  } catch (error) {
    console.error("Could not delete competitor", error);
    return new Response(superjson.stringify({ error: "Could not remove the driver." }), { status: 500 });
  }
}