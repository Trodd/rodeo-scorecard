// Builds a sample workbook with fake drivers and writes it to ../sample-scores.xlsx.
// Run: node test/make-sample.ts   (from the rodeo-staging folder)
import { writeFileSync } from "node:fs";
import { excelExport } from "./excelExport.ts";
import { detail } from "./sample-data.ts";


const blob = excelExport.workbookBlob(detail);
const bytes = new Uint8Array(await blob.arrayBuffer());
writeFileSync(new URL("../sample-scores.xlsx", import.meta.url), bytes);
console.log(excelExport.fileName(detail.scorecard), bytes.length, "bytes");
