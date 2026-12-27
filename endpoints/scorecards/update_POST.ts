import superjson from "superjson";
import { sql } from "kysely";
import { db } from "../../helpers/db";
import { scorecardStore } from "../../helpers/scorecardStore";
import type { Category } from "../../helpers/scoring";
import { schema, type OutputType } from "./update_POST.schema";

// Saves a layout (template): settings, info fields and sections.
// A started event's scorecard is locked so every driver is scored the same way;
// only its drivers can change.
export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: parsed.error.issues[0]?.message ?? "That layout could not be read." }), { status: 400 });
    }
    const { id, expectedVersion, layout } = parsed.data;
    const current = await scorecardStore.layout(id);
    if (!current) {
      return new Response(superjson.stringify({ error: "This layout no longer exists." }), { status: 404 });
    }
    if (!current.isTemplate) {
      return new Response(
        superjson.stringify({ error: "This event has started, so its scorecard is locked. You can still add and remove drivers." }),
        { status: 403 },
      );
    }

    // Every id must be unique within its section, and "limited by" must point at another section that still exists.
    for (const category of layout.categories) {
      const ids = [
        ...(category.parts ?? []).map((entry) => entry.id),
        ...(category.checklistGroups ?? []).flatMap((group) => [group.id, ...group.items.map((entry) => entry.id)]),
      ];
      if (new Set(ids).size !== ids.length) {
        return new Response(superjson.stringify({ error: `Two boxes in "${category.name}" share an id.` }), { status: 400 });
      }
    }
    const sectionIds = new Set(layout.categories.map((category) => category.id));
    const categories: Category[] = layout.categories.map((category) => {
      const clean: Category = { ...category };
      if (!clean.limitedBy || clean.limitedBy === clean.id || !sectionIds.has(clean.limitedBy)) delete clean.limitedBy;
      if (!clean.instructions?.trim()) delete clean.instructions;
      return clean;
    });

    const updated = await db
      .updateTable("scorecards")
      .set({
        title: layout.title,
        eventName: layout.title,
        competitorLabel: layout.competitorLabel,
        scoringMode: layout.scoringMode,
        scoreEntryMode: layout.scoreEntryMode,
        startingScore: layout.startingScore,
        pointUnit: layout.pointUnit?.trim() ? layout.pointUnit.trim() : null,
        instructions: layout.instructions.trim(),
        fields: layout.fields,
        categories,
        layoutVersion: sql<number>`layout_version + 1`,
        updatedAt: new Date(),
      })
      .where("id", "=", id)
      .where("isTemplate", "=", true)
      .where("layoutVersion", "=", expectedVersion)
      .executeTakeFirst();

    if (Number(updated.numUpdatedRows) === 0) {
      const exists = await scorecardStore.layout(id);
      return exists
        ? new Response(superjson.stringify({ error: "Someone else saved this layout while you were editing. Reload to see their changes." }), { status: 409 })
        : new Response(superjson.stringify({ error: "This event no longer exists." }), { status: 404 });
    }

    const detail = await scorecardStore.publish(id);
    if (!detail) throw new Error("Scorecard vanished after saving its layout");
    return new Response(superjson.stringify(detail satisfies OutputType));
  } catch (error) {
    console.error("Could not save layout", error);
    return new Response(superjson.stringify({ error: "Could not save the layout." }), { status: 500 });
  }
}