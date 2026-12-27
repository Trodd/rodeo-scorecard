import superjson from "superjson";
import { sql } from "kysely";
import { db } from "../../helpers/db";
import { scorecardStore } from "../../helpers/scorecardStore";
import { schema, type OutputType } from "./score_POST.schema";

// Records one tap or one typed score. Each change is merged into the driver's
// saved values in a single statement, so two judges scoring the same driver
// never overwrite each other's other boxes.
export async function handle(request: Request) {
  try {
    const parsed = schema.safeParse(superjson.parse(await request.text()));
    if (!parsed.success) {
      return new Response(superjson.stringify({ error: "That score could not be read." }), { status: 400 });
    }
    const { competitorId, change } = parsed.data;
    const row = await db
      .selectFrom("competitors")
      .select(["scorecardId"])
      .where("id", "=", competitorId)
      .executeTakeFirst();
    if (!row) {
      return new Response(superjson.stringify({ error: "This driver was removed." }), { status: 404 });
    }
    const card = await scorecardStore.layout(row.scorecardId);
    if (!card) {
      return new Response(superjson.stringify({ error: "This scorecard no longer exists." }), { status: 404 });
    }
    const category = card.categories.find((entry) => entry.id === change.categoryId);
    if (!category) {
      return new Response(superjson.stringify({ error: "That section is not on this scorecard." }), { status: 400 });
    }

    // jsonb patches are bound as plain objects: the driver serialises them itself.
    const update = db.updateTable("competitors").where("id", "=", competitorId);
    if (change.kind === "checklist") {
      const group = (category.checklistGroups ?? []).find((entry) => (entry.items ?? []).some((item) => item.id === change.itemId));
      if (!group) {
        return new Response(superjson.stringify({ error: "That box is not on this scorecard." }), { status: 400 });
      }
      const patch: Record<string, boolean> = { [change.itemId]: change.checked };
      // "Check one" groups: checking a box clears the others in its group.
      if (change.checked && group.pickOne) {
        for (const item of group.items) if (item.id !== change.itemId) patch[item.id] = false;
      }
      await update
        .set({
          checklistChecks: sql`jsonb_set(checklist_checks, ARRAY[${category.id}]::text[], coalesce(checklist_checks -> ${category.id}, '{}'::jsonb) || ${patch})`,
          updatedAt: new Date(),
        })
        .execute();
    } else if (change.kind === "checkoff") {
      await update
        .set({
          checks: sql`checks || ${{ [category.id]: change.checked }}`,
          updatedAt: new Date(),
        })
        .execute();
    } else {
      const parts = category.parts?.length ? category.parts : [{ id: category.id }];
      if (!parts.some((part) => part.id === change.partId)) {
        return new Response(superjson.stringify({ error: "That score box is not on this scorecard." }), { status: 400 });
      }
      await update
        .set({
          scores: sql`scores || ${{ [change.partId]: change.value }}`,
          updatedAt: new Date(),
        })
        .execute();
    }
    await db.updateTable("scorecards").set({ updatedAt: new Date() }).where("id", "=", card.id).execute();
    const detail = await scorecardStore.publish(card.id);
    if (!detail) throw new Error("Scorecard vanished after scoring");
    return new Response(superjson.stringify(detail satisfies OutputType));
  } catch (error) {
    console.error("Could not save score", error);
    return new Response(superjson.stringify({ error: "Could not save that score." }), { status: 500 });
  }
}