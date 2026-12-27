// Builds print samples from the fake event: ../print-sample.html (screen view of the pages)
// and print-only pages that Edge prints to PDF for checking the real paper layout.
// Run: node test/make-print-sample.ts   (from the rodeo-staging folder)
import { writeFileSync } from "node:fs";
import { printSheets } from "./printSheets.ts";
import { detail } from "./sample-data.ts";
import type { ScorecardDetail } from "./scoring.ts";

// A typed-in-scores event, to check the "points" layout too.
const pointsEvent: ScorecardDetail = {
  scorecard: {
    ...detail.scorecard, id: "pts", title: "Fall Forklift Rodeo", scoreEntryMode: "points", scoringMode: "points", startingScore: 100,
    categories: [
      { id: "walk", name: "Walk-around", parts: [{ id: "w1", name: "Forks and chains", max: 10 }, { id: "w2", name: "Fluid levels", max: 10 }] },
      { id: "drive", name: "Driving course", parts: [{ id: "d1", name: "Serpentine", max: 25 }, { id: "d2", name: "Stacking", max: 25 }, { id: "d3", name: "Time", max: 10 }] },
      { id: "test", name: "Written test", max: 20 },
    ],
  },
  competitors: [
    { id: "p1", name: "Sample Driver A", info: { location: "North yard" }, scores: { w1: 9, w2: 10, d1: 21.5, d2: 18, test: 17 }, checks: {}, checklistChecks: {}, updatedAt: "" },
    { id: "p2", name: "Sample Driver B", info: {}, scores: { w1: 7 }, checks: {}, checklistChecks: {}, updatedAt: "" },
  ],
};

const { sheet, standings, css, pageCss, rootId } = printSheets.html;
const page = (title: string, body: string, screen: string, landscape = false) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${css}${pageCss(landscape)}${screen}</style></head><body><p class="note">${title}</p><div id="${rootId}">${body}</div></body></html>`;
const onPaper = `@media screen { .note { display: none } }`;
const sheetsFor = (d: ScorecardDetail, doubleSided: boolean) =>
  d.scorecard && d.competitors.length ? [...d.competitors].map((c) => sheet(d, c, doubleSided)).join("") : "";

const out = (name: string, html: string) => writeFileSync(new URL(`./out/${name}`, import.meta.url), html);
import { mkdirSync } from "node:fs";
mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
// Print-only files: the root is hidden on screen and shown in print, as in the app.
out("standings.html", page("Standings", standings(detail), onPaper, true));
out("single.html", page("Single sided", sheetsFor(detail, false), onPaper));
out("double.html", page("Double sided", sheetsFor(detail, true), onPaper));
out("points.html", page("Points event", sheetsFor(pointsEvent, false), onPaper));
out("blank.html", page("Blank", sheet(detail, null, false), onPaper));
out("double-a.html", page("Double sided, one driver", sheet(detail, detail.competitors[0], true), onPaper));
out("points-a.html", page("Points event, one driver", sheet(pointsEvent, pointsEvent.competitors[0], false), onPaper));
out("points-double.html", page("Points event, double sided", sheet(pointsEvent, pointsEvent.competitors[1], true), onPaper));
console.log("wrote test/out/*.html");
