// Backend only: reads a scorecard with its drivers, and pushes the fresh copy to every open phone.
import { publishQuery, invalidateQuery } from "@floot/realtime";
import type { Selectable } from "kysely";
import { db } from "./db";
import type { Competitors, Scorecards } from "./schema";
import type { Category, Competitor, InfoField, ScorecardDetail, ScorecardLayout } from "./scoring";

function toLayout(row: Selectable<Scorecards>): ScorecardLayout {
  return {
    id: row.id,
    title: row.title,
    eventName: row.eventName,
    competitorLabel: row.competitorLabel,
    scoringMode: row.scoringMode,
    scoreEntryMode: row.scoreEntryMode,
    startingScore: Number(row.startingScore) || 0,
    pointUnit: row.pointUnit,
    instructions: row.instructions,
    fields: (row.fields as InfoField[]) ?? [],
    categories: (row.categories as Category[]) ?? [],
    isTemplate: row.isTemplate,
    updatedAt: new Date(row.updatedAt).toISOString(),
    layoutVersion: row.layoutVersion ?? 0,
  };
}

function toCompetitor(row: Selectable<Competitors>): Competitor {
  return {
    id: row.id,
    name: row.name,
    info: (row.info as Competitor["info"]) ?? {},
    scores: (row.scores as Competitor["scores"]) ?? {},
    checks: (row.checks as Competitor["checks"]) ?? {},
    checklistChecks: (row.checklistChecks as Competitor["checklistChecks"]) ?? {},
    updatedAt: new Date(row.updatedAt).toISOString(),
  };
}

async function layout(id: string): Promise<ScorecardLayout | null> {
  const row = await db.selectFrom("scorecards").selectAll().where("id", "=", id).executeTakeFirst();
  return row ? toLayout(row) : null;
}

async function load(id: string): Promise<ScorecardDetail | null> {
  const card = await layout(id);
  if (!card) return null;
  const rows = await db
    .selectFrom("competitors")
    .selectAll()
    .where("scorecardId", "=", id)
    .orderBy("createdAt", "asc")
    .execute();
  return { scorecard: card, competitors: rows.map(toCompetitor) };
}

/** Sends the scorecard's new state to every phone that has it open, and refreshes the event list. */
async function publish(id: string): Promise<ScorecardDetail | null> {
  const detail = await load(id);
  if (detail) await publishQuery(["scorecard", id], detail);
  await invalidateQuery(["scorecards", "all"]);
  return detail;
}

export const scorecardStore = { layout, load, publish };