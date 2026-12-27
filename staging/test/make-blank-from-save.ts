// Blank score sheet from one of the original app's saved layouts (trucking score2/saves/*.json).
// Run: node make-blank-from-save.ts "<save name>" [double] [print]
//   Saves folder: set RODEO_SAVES, or it uses Desktop/trucking score2/saves in your user folder.
//   print = the page sends itself to the printer when opened.
import { readFileSync, writeFileSync } from "node:fs";
import { printSheets } from "./printSheets.ts";
import type { ScorecardDetail } from "./scoring.ts";
const [name, sides, print] = process.argv.slice(2);
const saves = process.env.RODEO_SAVES ?? `${process.env.USERPROFILE ?? process.env.HOME}/Desktop/trucking score2/saves`;
const save = JSON.parse(readFileSync(`${saves}/${name}.json`, "utf8"));
const s = save.state;
const detail: ScorecardDetail = {
  scorecard: {
    id: save.id ?? "save", title: save.title ?? s.eventName ?? name, eventName: s.eventName ?? "", competitorLabel: s.competitorLabel || "Driver",
    scoringMode: s.scoringMode === "penalties" ? "penalties" : "points", scoreEntryMode: s.scoreEntryMode === "checkoffs" ? "checkoffs" : "points",
    startingScore: Number(s.startingScore) || 0, pointUnit: s.pointUnit ?? null, instructions: s.instructions ?? "",
    fields: s.fields ?? [], categories: s.categories ?? [], isTemplate: true, updatedAt: save.updatedAt ?? "", layoutVersion: 0,
  },
  competitors: [],
};
const { sheet, css, pageCss, rootId } = printSheets.html;
const file = `blank-${name.replace(/[^a-z0-9]+/gi, "-")}${sides === "double" ? "-double" : ""}${print === "print" ? "-print" : ""}.html`;
writeFileSync(new URL(`./out/${file}`, import.meta.url),
  `<!doctype html><html><head><meta charset="utf-8"><title>${name} blank score sheet</title><style>${css}${pageCss(false)}</style></head>` +
  `<body><div id="${rootId}">${sheet(detail, null, sides === "double")}</div>` +
  (print === "print" ? `<script>addEventListener("load", () => setTimeout(() => window.print(), 300));</script>` : "") + `</body></html>`);
console.log(file);
