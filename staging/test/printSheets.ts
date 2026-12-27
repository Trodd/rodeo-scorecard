// Printing, laid out like the original Rodeo Scorecard app:
//  - standings: one landscape table of every driver, ranked
//  - score sheets: one driver per sheet of paper, sections in two balanced columns,
//    single sided (both columns on the front) or double sided (second column on the back)
// The printout is built from the data, put in a hidden block, and only that block prints.
import { scoring, type Category, type Competitor, type ScorecardDetail, type ScorecardLayout } from "./scoring.ts";

const ROOT_ID = "rodeo-print";
const STYLE_ID = "rodeo-print-style";
const PAGE_ID = "rodeo-print-page";

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

function sectionSize(card: ScorecardLayout, category: Category): number {
  if (card.scoreEntryMode !== "checkoffs") return 3 + scoring.partsFor(category).length * 2;
  return 3 + (category.checklistGroups ?? []).reduce((size, group) => size + 1.5 + Math.ceil((group.items ?? []).length / 2), 0);
}

/** Splits the sections into two columns of about the same height, keeping their order. */
function columns(card: ScorecardLayout): [Category[], Category[]] {
  const result: [Category[], Category[]] = [[], []];
  const sizes = [0, 0];
  for (const category of card.categories) {
    const column = sizes[1] < sizes[0] ? 1 : 0;
    sizes[column] += sectionSize(card, category);
    result[column].push(category);
  }
  return result;
}

/** Long checklists print smaller, in one wide column split three ways, so a side still fits on a page. */
function needsCompact(card: ScorecardLayout): boolean {
  return (
    card.scoreEntryMode === "checkoffs" &&
    columns(card).some(
      (column) => column.reduce((size, category) => size + 3 + (category.checklistGroups ?? []).reduce((sum, group) => sum + 1.5 + (group.items ?? []).length, 0), 0) > 60,
    )
  );
}

const box = (checked: boolean) => `<span class="rp-box">${checked ? "✓" : ""}</span>`;

function sectionHtml(card: ScorecardLayout, competitor: Competitor | null, category: Category): string {
  const items = scoring.checklistItems(category);
  let body = "";
  if (card.scoreEntryMode === "checkoffs" && items.length) {
    const checks = competitor?.checklistChecks?.[category.id] ?? {};
    body =
      (category.instructions ? `<p class="rp-instructions">${esc(category.instructions)}</p>` : "") +
      (category.checklistGroups ?? [])
        .map((group) => {
          const heading = group.name || group.pickOne ? `<h4>${esc(group.name)}${group.pickOne ? " <small>(check one)</small>" : ""}</h4>` : "";
          const rows = (group.items ?? [])
            .map((item) => {
              const points = scoring.hasOwnPoints(item) ? ` <b class="rp-points">${esc(scoring.pointsLabel(card, scoring.itemPoints(category, item)))}</b>` : "";
              return `<div class="rp-item">${box(Boolean(checks[item.id]))}<span>${esc(item.name)}${points}</span></div>`;
            })
            .join("");
          return `<div class="rp-group">${heading}<div class="rp-items">${rows}</div></div>`;
        })
        .join("");
  } else if (card.scoreEntryMode === "checkoffs") {
    const checked = Boolean(competitor?.checks?.[category.id]);
    body = `<div class="rp-checkoff"><span class="rp-item">${box(checked)}<span>No scoring errors</span></span><span>Earns ${esc(scoring.formatScore(scoring.checkoffPoints(category)))} points</span></div>`;
  } else {
    body = scoring
      .partsFor(category)
      .map((part) => {
        const raw = competitor?.scores?.[part.id];
        const value = raw == null || raw === "" ? "" : esc(scoring.formatScore(Number(raw)));
        return `<div class="rp-part"><span>${esc(part.name)}</span><span class="rp-max">Max ${esc(scoring.formatScore(Number(part.max) || 0))}</span><span class="rp-score">Score <b>${value}</b></span></div>`;
      })
      .join("");
  }
  const subtotal = competitor ? scoring.formatScore(scoring.sectionScore(card, competitor, category)) : "";
  return `<section class="rp-section"><header>${esc(category.name)}</header><div class="rp-body">${body}</div><footer><span>Section subtotal</span><strong>${subtotal}</strong></footer></section>`;
}

/** One driver's score sheet, as one page (single sided) or two (double sided). Pass no driver for a blank sheet. */
function sheetHtml(detail: ScorecardDetail, competitor: Competitor | null, doubleSided: boolean): string {
  const card = detail.scorecard;
  const label = card.competitorLabel || "Driver";
  const name = competitor ? competitor.name || `Unnamed ${label.toLowerCase()}` : "";
  const order = scoring.ranked(card, detail.competitors);
  const rank = competitor ? order.findIndex((entry) => entry.id === competitor.id) + 1 : 0;
  const total = competitor ? scoring.formatScore(scoring.total(card, competitor)) : "";
  const subtitle =
    card.scoreEntryMode === "checkoffs"
      ? card.instructions || "Check passed checklist items. Sections without checklists use the No scoring errors check-off."
      : card.instructions || "Enter scores by part. Section subtotals and the overall score add up automatically.";
  const profile = [`<div class="rp-field"><span>${esc(label)}</span><strong>${esc(name) || "&nbsp;"}</strong></div>`]
    .concat(card.fields.map((field) => `<div class="rp-field"><span>${esc(field.name)}</span><strong>${esc(competitor?.info?.[field.id] || (competitor ? "—" : "")) || "&nbsp;"}</strong></div>`))
    .join("");
  const [left, right] = columns(card);
  const column = (list: Category[]) => `<div class="rp-column">${list.map((category) => sectionHtml(card, competitor, category)).join("")}</div>`;
  const header =
    (competitor
      ? `<div class="rp-head"><p class="rp-eyebrow">${esc(card.title)} · Score sheet</p><h2>${esc(name)}</h2>`
      : `<div class="rp-head"><p class="rp-eyebrow">Score sheet</p><h2>${esc(card.title)}</h2>`) +
    `<p class="rp-subtitle">${esc(subtitle)}</p></div>` +
    `<div class="rp-profile">${profile}</div>`;
  const starts = card.startingScore ? ` (starts at ${esc(scoring.formatScore(card.startingScore))})` : "";
  // A blank sheet has no rank to write in; the empty span keeps the overall score on the right.
  const rankText = competitor ? `Rank ${rank ? `#${rank} of ${order.length}` : "____"}` : "";
  const footer = `<div class="rp-total"><span>${rankText}</span><span>Overall score${starts} <strong>${total || "______"}</strong></span></div>`;
  const compact = needsCompact(card) ? " rp-compact" : "";

  if (!doubleSided) {
    return `<div class="rp-page rp-sheet${compact}">${header}<div class="rp-columns">${column(left)}${column(right)}</div>${footer}</div>`;
  }
  const backHeading = `<div class="rp-back-heading">${esc(name || label)} · ${right.length ? "Score sheet (continued)" : "Back"}</div>`;
  return (
    `<div class="rp-page rp-sheet${compact}">${header}<div class="rp-columns rp-one">${column(left)}</div>${right.length ? "" : footer}</div>` +
    `<div class="rp-page rp-sheet${compact}">${backHeading}${right.length ? `<div class="rp-columns rp-one">${column(right)}</div>${footer}` : ""}</div>`
  );
}

function standingsHtml(detail: ScorecardDetail): string {
  const card = detail.scorecard;
  const order = scoring.ranked(card, detail.competitors);
  const head = ["Rank", card.competitorLabel || "Driver", ...card.fields.map((f) => f.name), ...card.categories.map((c) => c.name), "Total"];
  const rows = order
    .map((competitor, index) => {
      const cells = [
        String(index + 1),
        competitor.name,
        ...card.fields.map((field) => competitor.info?.[field.id] ?? ""),
        ...card.categories.map((category) => scoring.formatScore(scoring.sectionScore(card, competitor, category))),
        scoring.formatScore(scoring.total(card, competitor)),
      ];
      return `<tr>${cells.map((cell, i) => `<td${i === cells.length - 1 ? ' class="rp-strong"' : ""}>${esc(cell)}</td>`).join("")}</tr>`;
    })
    .join("");
  const mode = `${card.scoringMode === "penalties" ? "Lowest score wins" : "Highest score wins"} · ${order.length} ${(card.competitorLabel || "Driver").toLowerCase()}s`;
  return (
    `<div class="rp-page rp-standings"><div class="rp-head"><p class="rp-eyebrow">Standings</p><h2>${esc(card.title)}</h2><p class="rp-subtitle">${mode}</p></div>` +
    `<table><thead><tr>${head.map((cell) => `<th>${esc(cell)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`
  );
}

const css = `
#${ROOT_ID} { display: none; }
@media print {
  html, body { height: auto !important; min-height: 0 !important; overflow: visible !important; background: #fff !important; }
  body > *:not(#${ROOT_ID}) { display: none !important; }
  #${ROOT_ID} { display: block !important; }
}
#${ROOT_ID} { color: #111; font: 8pt/1.3 "DM Sans", Arial, Helvetica, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
#${ROOT_ID} .rp-page { break-after: page; page-break-after: always; }
#${ROOT_ID} .rp-page:last-child { break-after: auto; page-break-after: auto; }
#${ROOT_ID} .rp-head { margin-bottom: 8px; }
#${ROOT_ID} .rp-eyebrow { margin: 0 0 2px; color: #555; font-size: 7pt; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
#${ROOT_ID} h2 { margin: 0 0 2px; font-size: 16pt; line-height: 1.15; }
#${ROOT_ID} .rp-subtitle { margin: 0; color: #444; font-size: 7pt; }
#${ROOT_ID} .rp-profile { display: grid; grid-template-columns: repeat(auto-fit, minmax(1.4in, 1fr)); gap: 5px; margin-bottom: 7px; }
#${ROOT_ID} .rp-field { padding: 4px 6px; border: 1px solid #bbb; }
#${ROOT_ID} .rp-field span { display: block; margin-bottom: 2px; color: #555; font-size: 6pt; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; }
#${ROOT_ID} .rp-field strong { font-size: 8pt; }
#${ROOT_ID} .rp-columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; align-items: start; }
#${ROOT_ID} .rp-columns.rp-one { grid-template-columns: minmax(0, 1fr); }
#${ROOT_ID} .rp-column { display: grid; gap: 6px; align-content: start; min-width: 0; }
#${ROOT_ID} .rp-section { border: 1px solid #999; break-inside: avoid; page-break-inside: avoid; }
#${ROOT_ID} .rp-section > header { padding: 3px 6px; border-bottom: 1px solid #999; background: #eef2ee; font-size: 8pt; font-weight: 700; }
#${ROOT_ID} .rp-body { padding: 3px 6px; }
#${ROOT_ID} .rp-section > footer { display: flex; justify-content: space-between; padding: 2px 6px; border-top: 1px solid #bbb; font-size: 7pt; }
#${ROOT_ID} .rp-section > footer strong { min-width: .5in; border-bottom: 1px solid #555; text-align: right; font-size: 8pt; }
#${ROOT_ID} .rp-instructions { margin: 1px 0 4px; color: #444; font-size: 6pt; }
#${ROOT_ID} .rp-group { margin-bottom: 4px; padding-bottom: 3px; border-bottom: 1px solid #e3e3e3; break-inside: avoid; page-break-inside: avoid; }
#${ROOT_ID} .rp-group:last-child { margin-bottom: 0; border-bottom: 0; }
#${ROOT_ID} h4 { margin: 0 0 2px; font-size: 7pt; }
#${ROOT_ID} h4 small { color: #555; font-weight: 500; }
#${ROOT_ID} .rp-items { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 6px; }
#${ROOT_ID} .rp-item { display: flex; align-items: flex-start; gap: 4px; font-size: 6.5pt; line-height: 1.2; min-width: 0; }
#${ROOT_ID} .rp-box { flex: 0 0 9px; width: 9px; height: 9px; margin-top: 1px; border: 1px solid #222; font-size: 8px; line-height: 8px; text-align: center; font-weight: 700; }
#${ROOT_ID} .rp-points { white-space: nowrap; }
#${ROOT_ID} .rp-checkoff { display: flex; justify-content: space-between; align-items: center; padding: 3px 0; font-size: 7pt; }
#${ROOT_ID} .rp-part { display: grid; grid-template-columns: minmax(0, 1fr) .7in 1in; gap: 5px; align-items: end; padding: 5px 0; border-bottom: 1px solid #e3e3e3; font-size: 7pt; }
#${ROOT_ID} .rp-part:last-child { border-bottom: 0; }
#${ROOT_ID} .rp-score b { display: inline-block; min-width: .45in; border-bottom: 1px solid #555; text-align: center; }
#${ROOT_ID} .rp-total { display: flex; justify-content: space-between; align-items: center; margin-top: 7px; padding: 5px 7px; border: 1.5px solid #333; font-size: 9pt; font-weight: 700; }
#${ROOT_ID} .rp-total strong { margin-left: 6px; font-size: 13pt; }
#${ROOT_ID} .rp-back-heading { margin-bottom: 6px; font-size: 10pt; font-weight: 700; }
#${ROOT_ID} .rp-compact .rp-columns { grid-template-columns: minmax(0, 1fr); }
#${ROOT_ID} .rp-compact .rp-body { column-count: 3; column-gap: 14px; }
#${ROOT_ID} .rp-compact .rp-instructions { column-span: all; }
#${ROOT_ID} table { width: 100%; border-collapse: collapse; }
#${ROOT_ID} th, #${ROOT_ID} td { padding: 3px 5px; border: 1px solid #bbb; font-size: 7.5pt; text-align: left; vertical-align: top; }
#${ROOT_ID} th { background: #eef2ee; font-weight: 700; }
#${ROOT_ID} tbody tr:nth-child(even) td { background: #f6f8f6; }
#${ROOT_ID} .rp-strong { font-weight: 700; }
`;

function cleanup() {
  document.getElementById(ROOT_ID)?.remove();
  document.getElementById(PAGE_ID)?.remove();
}

/**
 * Paper size for this printout: letter, portrait for score sheets and landscape for the standings table.
 * The paper margin is 0 so the browser leaves off its own header and footer (date, page title, web address);
 * the white space around the page comes from padding instead, repeated on every page a long table runs onto.
 */
const pageCss = (landscape: boolean) => {
  const edge = landscape ? ".3in" : ".35in";
  return `@media print { @page { size: letter ${landscape ? "landscape" : "portrait"}; margin: 0; } #${ROOT_ID} .rp-page { padding: ${edge}; box-decoration-break: clone; -webkit-box-decoration-break: clone; } }`;
};

function printHtml(html: string, landscape = false) {
  cleanup();
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }
  const page = document.createElement("style");
  page.id = PAGE_ID;
  page.textContent = pageCss(landscape);
  document.head.appendChild(page);
  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.innerHTML = html;
  document.body.appendChild(root);
  // Phones don't wait for printing to finish and redraw the preview when paper or colour changes,
  // so there the printout stays until the screen is touched again (as in the original app).
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch) document.addEventListener("pointerdown", cleanup, { once: true, capture: true });
  else window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
}

export const printSheets = {
  /** Every driver ranked, on landscape paper. */
  standings: (detail: ScorecardDetail) => printHtml(standingsHtml(detail), true),
  /** Score sheets for the given drivers (all of them when no ids are given), best first. */
  sheets: (detail: ScorecardDetail, doubleSided: boolean, competitorIds?: string[]) => {
    const order = scoring.ranked(detail.scorecard, detail.competitors).filter((entry) => !competitorIds || competitorIds.includes(entry.id));
    printHtml(order.map((competitor) => sheetHtml(detail, competitor, doubleSided)).join(""));
  },
  /** An empty sheet to fill in by hand, e.g. as a paper backup. */
  blank: (detail: ScorecardDetail, doubleSided: boolean) => printHtml(sheetHtml(detail, null, doubleSided)),
  /** For tests and previews. */
  html: { sheet: sheetHtml, standings: standingsHtml, css, pageCss, rootId: ROOT_ID },
};
