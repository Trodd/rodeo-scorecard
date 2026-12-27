// Pastes the app's scoring + printSheets code into preview.html (between the print-code markers),
// so the preview prints with exactly the code that goes to Floot. Run: node test/build-preview.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
const root = new URL("../", import.meta.url);
const js = (f) => stripTypeScriptTypes(readFileSync(new URL(f, root), "utf8"))
  .replace(/^import .*$/gm, "").replace(/^export (const|function)/gm, "$1").replace(/\n{3,}/g, "\n\n");
const code = `<!-- print-code:start --><script>
// Pasted from test/scoring.ts and src/helpers/printSheets.tsx by test/build-preview.mjs. Do not edit here.
const { scoring, printSheets } = (() => {
${js("test/scoring.ts")}
${js("src/helpers/printSheets.tsx")}
return { scoring, printSheets };
})();
</script><!-- print-code:end -->`;
const file = new URL("preview.html", root);
const html = readFileSync(file, "utf8");
const next = html.replace(/<!-- print-code:start -->[\s\S]*?<!-- print-code:end -->/, () => code);
if (next === html && !html.includes(code)) throw new Error("print-code markers not found");
writeFileSync(file, next);
console.log("preview.html: print code updated");
