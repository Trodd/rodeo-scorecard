// Builds the Excel results workbook in the browser, with no extra libraries.
// Ported from the original Rodeo Scorecard app so the sheet looks the same:
// a Summary sheet ranked by total, then one sheet per driver with every box.
import { scoring, type Category, type Competitor, type ScorecardDetail, type ScorecardLayout } from "./scoring.ts";

type Cell = { value: string | number | boolean | null; style: number };
type Row = { cells: Cell[]; height?: number };

// Style numbers index the cellXfs list in stylesXml().
const S = { title: 1, subtitle: 2, header: 3, row: 4, stripe: 5, section: 6, total: 7, label: 8, value: 9, passed: 10, missed: 11, num: 12, numStripe: 13 };

function xml(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] as string);
}

function column(index: number): string {
  let name = "";
  while (index > 0) {
    const remainder = (index - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    index = Math.floor((index - 1) / 26);
  }
  return name;
}

function cellXml(reference: string, cell: Cell): string {
  const attributes = ` r="${reference}" s="${cell.style}"`;
  const { value } = cell;
  if (value == null || value === "") return `<c${attributes}/>`;
  if (typeof value === "number" && Number.isFinite(value)) return `<c${attributes}><v>${value}</v></c>`;
  if (typeof value === "boolean") return `<c${attributes} t="b"><v>${value ? 1 : 0}</v></c>`;
  return `<c${attributes} t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
}

function worksheet(options: { rows: Row[]; widths: number[]; merges?: string[]; autoFilter?: string; freezeRows?: number }): string {
  const data = options.rows
    .map((row, index) => {
      const number = index + 1;
      const height = row.height ? ` ht="${row.height}" customHeight="1"` : "";
      return `<row r="${number}"${height}>${row.cells.map((cell, i) => cellXml(column(i + 1) + number, cell)).join("")}</row>`;
    })
    .join("");
  const cols = options.widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join("");
  const freeze = options.freezeRows ?? 0;
  const views = freeze
    ? `<sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="${freeze}" topLeftCell="A${freeze + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${freeze + 1}" sqref="A${freeze + 1}"/></sheetView></sheetViews>`
    : `<sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews>`;
  const filter = options.autoFilter ? `<autoFilter ref="${options.autoFilter}"/>` : "";
  const merges = options.merges?.length
    ? `<mergeCells count="${options.merges.length}">${options.merges.map((range) => `<mergeCell ref="${range}"/>`).join("")}</mergeCells>`
    : "";
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `${views}<sheetFormatPr defaultRowHeight="18"/><cols>${cols}</cols><sheetData>${data}</sheetData>${filter}${merges}` +
    `<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>`
  );
}

function stylesXml(): string {
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="0.##"/></numFmts><fonts count="5">' +
    '<font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="17"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><i/><sz val="10"/><color rgb="FF58665E"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF214D36"/><name val="Calibri"/><family val="2"/></font></fonts>' +
    '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF17613D"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFEAF5EE"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF4F7F4"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left style="thin"><color rgb="FFDCE5DE"/></left><right style="thin"><color rgb="FFDCE5DE"/></right>' +
    '<top style="thin"><color rgb="FFDCE5DE"/></top><bottom style="thin"><color rgb="FFDCE5DE"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="14">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="2" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="164" fontId="4" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment vertical="center"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
  );
}

function sheetName(value: string, used: string[]): string {
  let base = value.replace(/[\\/*?:[\]]/g, " ").replace(/^'+|'+$/g, "").trim() || "Driver";
  base = base.slice(0, 31);
  let candidate = base;
  for (let suffix = 2; used.some((name) => name.toLowerCase() === candidate.toLowerCase()); suffix += 1) {
    const ending = ` (${suffix})`;
    candidate = base.slice(0, 31 - ending.length) + ending;
  }
  used.push(candidate);
  return candidate;
}

function sectionRows(card: ScorecardLayout, competitor: Competitor, category: Category, rows: Row[], merges: string[]) {
  const sectionRow = rows.length + 1;
  rows.push({
    cells: [
      { value: category.name, style: S.section },
      { value: "", style: S.section },
      { value: "Section subtotal", style: S.label },
      { value: scoring.sectionScore(card, competitor, category), style: S.total },
    ],
    height: 24,
  });
  merges.push(`A${sectionRow}:B${sectionRow}`);
  const items = scoring.checklistItems(category);
  const checkoffs = card.scoreEntryMode === "checkoffs";
  const headers = checkoffs
    ? items.length
      ? ["Checklist item", "Passed", "Points each", "Points earned"]
      : ["Scoring rule", "Passed", "Preset points", "Points earned"]
    : ["Score part", "Score", "Maximum", ""];
  rows.push({ cells: headers.map((value) => ({ value, style: S.header })), height: 23 });

  if (checkoffs && items.length) {
    const checks = competitor.checklistChecks?.[category.id];
    const entries = (category.checklistGroups ?? []).flatMap((group) => (group.items ?? []).map((item) => ({ item, group })));
    entries.forEach(({ item, group }, index) => {
      const own = scoring.hasOwnPoints(item);
      const passed = Boolean(checks?.[item.id]);
      const stripe = index % 2 ? S.stripe : S.row;
      const points = scoring.itemPoints(category, item);
      rows.push({
        cells: [
          { value: (own && group.name ? `${group.name} - ` : "") + item.name, style: stripe },
          { value: own ? (passed ? "Checked" : "") : passed ? "Passed" : "Missed", style: own ? stripe : passed ? S.passed : S.missed },
          { value: points, style: S.num },
          { value: passed ? points : 0, style: index % 2 ? S.numStripe : S.num },
        ],
        height: 21,
      });
    });
  } else if (checkoffs) {
    const passed = Boolean(competitor.checks?.[category.id]);
    const points = scoring.checkoffPoints(category);
    rows.push({
      cells: [
        { value: "No scoring errors", style: S.row },
        { value: passed ? "Passed" : "Missed", style: passed ? S.passed : S.missed },
        { value: points, style: S.num },
        { value: passed ? points : 0, style: S.num },
      ],
      height: 21,
    });
  } else {
    scoring.partsFor(category).forEach((part, index) => {
      const raw = competitor.scores?.[part.id];
      rows.push({
        cells: [
          { value: part.name, style: index % 2 ? S.stripe : S.row },
          { value: raw == null || raw === "" ? "" : Number(raw), style: index % 2 ? S.numStripe : S.num },
          { value: Number(part.max) || 0, style: S.num },
          { value: "", style: index % 2 ? S.stripe : S.row },
        ],
        height: 21,
      });
    });
  }
  rows.push({ cells: [] });
}

/** Store-only zip (no compression), which is all an .xlsx needs. */
function zip(files: { name: string; content: string }[]): Blob {
  const encoder = new TextEncoder();
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[i] = value >>> 0;
  }
  const crc32 = (bytes: Uint8Array) => {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  };
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    const crc = crc32(data);
    const header = new Uint8Array(30 + name.length);
    const lv = new DataView(header.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(12, 0x0021, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    header.set(name, 30);
    local.push(header, data);
    const entry = new Uint8Array(46 + name.length);
    const cv = new DataView(entry.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(14, 0x0021, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    entry.set(name, 46);
    central.push(entry);
    offset += header.length + data.length;
  }
  const centralSize = central.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...local, ...central, end] as BlobPart[], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function workbookBlob(detail: ScorecardDetail): Blob {
  const card = detail.scorecard;
  const title = card.title || "Rodeo";
  const label = card.competitorLabel || "Driver";
  const competitors = scoring.ranked(card, detail.competitors);

  // Summary sheet
  const headers = ["Rank", label, ...card.fields.map((f) => f.name), ...card.categories.map((c) => c.name), "Overall score"];
  const summary: Row[] = [
    { cells: [{ value: title, style: S.title }], height: 30 },
    {
      cells: [
        {
          value: `Rodeo Scorecard | ${card.scoreEntryMode === "checkoffs" ? "Section check-offs" : "Points by part"} | ${card.scoringMode === "penalties" ? "Lowest score wins" : "Highest score wins"} | Exported ${new Date().toLocaleString()}`,
          style: S.subtitle,
        },
      ],
      height: 21,
    },
    { cells: [] },
    { cells: headers.map((value) => ({ value, style: S.header })), height: 24 },
  ];
  competitors.forEach((competitor, index) => {
    const stripe = index % 2 ? S.stripe : S.row;
    summary.push({
      cells: [
        { value: index + 1, style: stripe },
        { value: competitor.name || `Unnamed ${label.toLowerCase()}`, style: stripe },
        ...card.fields.map((field) => ({ value: competitor.info?.[field.id] ?? "", style: stripe })),
        ...card.categories.map((category) => ({ value: scoring.sectionScore(card, competitor, category), style: stripe })),
        { value: scoring.total(card, competitor), style: S.total },
      ],
      height: 22,
    });
  });
  const lastColumn = column(headers.length);
  const sheets = [
    {
      name: "Summary",
      xml: worksheet({
        rows: summary,
        widths: [8, 25, ...card.fields.map(() => 18), ...card.categories.map(() => 16), 17],
        merges: [`A1:${lastColumn}1`, `A2:${lastColumn}2`],
        autoFilter: `A4:${lastColumn}${Math.max(summary.length, 4)}`,
        freezeRows: 4,
      }),
    },
  ];

  // One sheet per driver
  const used = ["Summary"];
  competitors.forEach((competitor, index) => {
    const name = competitor.name || `Unnamed ${label.toLowerCase()}`;
    const totalScore = scoring.total(card, competitor);
    const rows: Row[] = [
      { cells: [{ value: `${title} | ${name}`, style: S.title }], height: 30 },
      { cells: [{ value: `Rank #${index + 1} | Overall score: ${scoring.formatScore(totalScore)}`, style: S.subtitle }], height: 21 },
      { cells: [] },
      {
        cells: [
          { value: label, style: S.label },
          { value: name, style: S.value },
          { value: "Overall score", style: S.label },
          { value: totalScore, style: S.total },
        ],
        height: 22,
      },
    ];
    for (let i = 0; i < card.fields.length; i += 2) {
      const first = card.fields[i];
      const second = card.fields[i + 1];
      rows.push({
        cells: [
          { value: first.name, style: S.label },
          { value: competitor.info?.[first.id] ?? "", style: S.value },
          { value: second ? second.name : "", style: S.label },
          { value: second ? competitor.info?.[second.id] ?? "" : "", style: S.value },
        ],
        height: 22,
      });
    }
    rows.push({ cells: [] });
    const merges = ["A1:D1", "A2:D2"];
    card.categories.forEach((category) => sectionRows(card, competitor, category, rows, merges));
    const overallRow = rows.length + 1;
    rows.push({
      cells: [
        { value: "Overall score" + (card.startingScore ? ` (starts at ${card.startingScore})` : ""), style: S.section },
        { value: "", style: S.section },
        { value: "", style: S.section },
        { value: totalScore, style: S.total },
      ],
      height: 26,
    });
    merges.push(`A${overallRow}:C${overallRow}`);
    sheets.push({ name: sheetName(name, used), xml: worksheet({ rows, widths: [42, 17, 18, 18], merges, freezeRows: 4 }) });
  });

  const rels =
    sheets
      .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
      .join("") +
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;
  const sheetList = sheets.map((sheet, i) => `<sheet name="${xml(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("");
  const overrides = sheets
    .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
    .join("");
  const files = [
    {
      name: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    },
    {
      name: "docProps/core.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title><dc:creator>Rodeo Scorecard</dc:creator></cp:coreProperties>`,
    },
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheetList}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    },
    { name: "xl/_rels/workbook.xml.rels", content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>` },
    { name: "xl/styles.xml", content: stylesXml() },
    ...sheets.map((sheet, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, content: sheet.xml })),
  ];
  return zip(files);
}

function fileName(card: ScorecardLayout): string {
  const base = (card.title || "rodeo").trim().replace(/[\\/:*?"<>|]+/g, "-");
  return `${base || "rodeo"}-scores.xlsx`;
}

export const excelExport = { workbookBlob, fileName };
