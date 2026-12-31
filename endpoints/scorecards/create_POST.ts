import superjson from "superjson";
import { nanoid } from "nanoid";
import { invalidateQuery } from "@floot/realtime";
import { db } from "../../helpers/db";
import { schema, EMPTY_LAYOUT_ID, type OutputType } from "./create_POST.schema";

// A new event copies the layout of a template (or of another event). Drivers and scores are never copied.
// With asLayout it makes a new layout the same way, or an empty one, to edit on a computer.
export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: parsed.error.issues[0]?.message ?? "Invalid input." }), { status: 400 });
    }
    const asLayout = parsed.data.asLayout === true;
    const source =
      asLayout && parsed.data.templateId === EMPTY_LAYOUT_ID
        ? {
            competitorLabel: "Driver",
            scoringMode: "points" as const,
            scoreEntryMode: "checkoffs" as const,
            startingScore: "0",
            pointUnit: null,
            instructions: "",
            fields: [],
            categories: [],
          }
        : await db.selectFrom("scorecards").selectAll().where("id", "=", parsed.data.templateId).executeTakeFirst();
    if (!source) {
      return new Response(superjson.stringify({ error: "That layout no longer exists." }), { status: 404 });
    }
    const id = nanoid();
    await db
      .insertInto("scorecards")
      .values({
        id,
        title: parsed.data.title,
        eventName: parsed.data.title,
        competitorLabel: source.competitorLabel,
        scoringMode: source.scoringMode,
        scoreEntryMode: source.scoreEntryMode,
        startingScore: source.startingScore,
        pointUnit: source.pointUnit,
        instructions: source.instructions,
        fields: source.fields,
        categories: source.categories,
        isTemplate: asLayout,
      })
      .execute();
    await invalidateQuery(["scorecards", "all"]);
    return new Response(superjson.stringify({ id } satisfies OutputType));
  } catch (error) {
    console.error("Could not create scorecard", error);
    return new Response(superjson.stringify({ error: "Could not create it. Try again." }), { status: 500 });
  }
}