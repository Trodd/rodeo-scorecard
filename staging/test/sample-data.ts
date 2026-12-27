// Fake event used by the local samples.
import type { ScorecardDetail } from "./scoring.ts";

export const detail: ScorecardDetail = {
  scorecard: {
    id: "sample", title: "Spring Truck Rodeo 2027", eventName: "Spring Truck Rodeo 2027", competitorLabel: "Driver",
    scoringMode: "points", scoreEntryMode: "checkoffs", startingScore: 0, pointUnit: null, instructions: "",
    fields: [{ id: "location", name: "Location" }, { id: "truck", name: "Vehicle" }, { id: "date", name: "Date" }],
    categories: [
      {
        id: "pre", name: "Pre-trip inspection", presetPoints: 5,
        checklistGroups: [{ id: "g1", name: "All trucks", items: [
          { id: "i1", name: "1. Crack in mirror (sticker)", points: 5 },
          { id: "i2", name: "2. Lug nut missing", points: 10 },
          { id: "i3", name: "3. Hood not latched", points: 10 },
        ] }],
      },
      {
        id: "course", name: "Course", presetPoints: 10,
        checklistGroups: [
          { id: "g2", name: "Lane", pickOne: true, items: [{ id: "c1", name: "Lane left", points: 20 }, { id: "c2", name: "Lane right", points: 15 }] },
          { id: "g3", name: "Penalties", items: [{ id: "c3", name: "Hit a cone", points: -5 }, { id: "c4", name: "Stopped past line", points: null }] },
        ],
      },
      { id: "safety", name: "Safety", presetPoints: 25 },
    ],
    isTemplate: false, updatedAt: new Date().toISOString(), layoutVersion: 0,
  },
  competitors: [
    { id: "a", name: "Sample Driver A", info: { location: "North yard", truck: "Truck 12", date: "2027-04-10" }, scores: {}, checks: { safety: true },
      checklistChecks: { pre: { i1: true, i2: true }, course: { c1: true, c3: true } }, updatedAt: "" },
    { id: "b", name: "Sample Driver B", info: { location: "South yard", truck: "Truck 7", date: "2027-04-10" }, scores: {}, checks: {},
      checklistChecks: { pre: { i3: true }, course: { c2: true, c4: true } }, updatedAt: "" },
    { id: "c", name: "Sample/Driver: C & \"Co\"", info: { location: "East <depot>", truck: "Truck 3" }, scores: {}, checks: { safety: true },
      checklistChecks: {}, updatedAt: "" },
  ],
};
