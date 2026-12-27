// One sample score sheet that sends itself to the printer when opened (for a paper test copy).
import { writeFileSync } from "node:fs";
import { printSheets } from "./printSheets.ts";
import { detail } from "./sample-data.ts";
const { sheet, css, pageCss, rootId } = printSheets.html;
writeFileSync(new URL("./out/print-one.html", import.meta.url),
  `<!doctype html><html><head><meta charset="utf-8"><title>Rodeo score sheet test</title><style>${css}${pageCss(false)}</style></head>` +
  `<body><div id="${rootId}">${sheet(detail, detail.competitors[0], false)}</div><script>addEventListener("load", () => setTimeout(() => window.print(), 300));</script></body></html>`);
console.log("wrote out/print-one.html");
