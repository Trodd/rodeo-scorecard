import superjson from "superjson";
import { sql } from "kysely";
import { db } from "../../helpers/db";
import type { OutputType } from "./list_GET.schema";

export async function handle(request: Request) {
  try {
    const rows = await db
      .selectFrom("scorecards")
      .leftJoin("competitors", "competitors.scorecardId", "scorecards.id")
      .select([
        "scorecards.id",
        "scorecards.title",
        "scorecards.eventName",
        "scorecards.competitorLabel",
        "scorecards.isTemplate",
        "scorecards.updatedAt",
        sql<number>`count(competitors.id)::int`.as("competitorCount"),
        sql<number>`jsonb_array_length(scorecards.categories)::int`.as("sectionCount"),
      ])
      .groupBy("scorecards.id")
      .orderBy("scorecards.updatedAt", "desc")
      .execute();
    const scorecards = rows.map((row) => ({
      id: row.id,
      title: row.title,
      eventName: row.eventName,
      competitorLabel: row.competitorLabel,
      isTemplate: row.isTemplate,
      competitorCount: Number(row.competitorCount) || 0,
      sectionCount: Number(row.sectionCount) || 0,
      updatedAt: new Date(row.updatedAt).toISOString(),
    }));
    return new Response(superjson.stringify({ scorecards } satisfies OutputType));
  } catch (error) {
    console.error("Could not list scorecards", error);
    return new Response(superjson.stringify({ error: "Could not load the scorecards." }), { status: 500 });
  }
}