import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({});

export type InputType = z.infer<typeof schema>;

export type ScorecardSummary = {
  id: string;
  title: string;
  eventName: string;
  competitorLabel: string;
  isTemplate: boolean;
  competitorCount: number;
  sectionCount: number;
  updatedAt: string;
};

export type OutputType = { scorecards: ScorecardSummary[] };

export const getScorecardList = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/scorecards/list`, { method: "GET", ...init });
  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  return superjson.parse<OutputType>(await result.text());
};