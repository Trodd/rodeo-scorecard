// Fakes the app page (scrolling root, fixed header, a badge) and runs printSheets.sheets() the way the app will,
// so Edge's print-to-PDF shows what really comes out of the printer. Local testing only.
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const js = (f) => stripTypeScriptTypes(readFileSync(new URL(f, import.meta.url), "utf8"))
  .replace(/^import .*$/gm, "").replace(/^export (const|function|type)/gm, "$1");
const data = js("./sample-data.ts").replace(/^const detail/m, "var detail");
const [, mode, double] = process.argv.slice(1);
const call = mode === "standings" ? "printSheets.standings(detail)" : `printSheets.sheets(detail, ${double === "double"})`;
const html = `<!doctype html><html style="height:100%;overflow:hidden"><head><meta charset="utf-8">
<style>body{margin:0;height:100%;overflow:hidden;background:#17251f;font-family:Arial}#app{height:100%;overflow:auto;color:#fff}
header{position:fixed;top:0;left:0;right:0;height:60px;background:#0d1512}.badge{position:fixed;right:8px;bottom:8px;background:#fff;padding:4px}</style></head>
<body><div id="app"><header>APP HEADER (must not print)</header><div style="height:3000px;padding-top:80px">App screen (must not print)</div></div>
<div class="badge">Made with Floot</div>
<script>
${js("./scoring.ts")}
${js("./printSheets.ts")}
${data}
window.print = () => {};
${call};
</script></body></html>`;
writeFileSync(new URL(`./out/app-${mode}${double ? "-" + double : ""}.html`, import.meta.url), html);
