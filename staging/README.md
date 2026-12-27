# Rodeo Scorecard: local staging

This folder holds changes that are ready to go but not yet applied to the Floot app. They're waiting because Floot's free plan allows 100 build actions a day.

The live app is at https://rodeoscoreboard.floot.app. On GitHub this is the `floot-app/` folder of the repo; the original app at the top of the repo is a separate copy and is not changed by any of this. The full Floot app code is added here after these changes are published.

## See it
- `preview.html`: a look-alike preview with sample data. Use the yellow strip to switch screens: Events, Driver list, Score sheet, Locked event, Edit on a phone, New event window. **Simulate no signal** shows what offline scoring looks like. **Print** (driver list) and **⋮ → Print score sheet** (score sheet) open your browser's real print window with the app's own print code. Under 960px wide it shows the phone layout; 960px and wider shows the desktop layout.
- `sample-scores.xlsx`: a real Excel file made by the new export code from fake drivers.
- `icon/icon.html`: the home-screen icon design.
- `test/out/*.pdf`: real printouts made by Edge from the print code (single sided, double sided, typed scores, blank sheet, standings).

## Apply (in this order)
1. `patches/01-lock-started-events.patch`: once an event has started, its scorecard is locked. Only drivers can change. Layouts stay editable.
2. `patches/02-wider-desktop.patch`: on screens 960px and wider, the events and driver list pages are wider, with two columns. Phones are unchanged.
3. Write `src/helpers/excelExport.tsx` to `helpers/excelExport.tsx`. Then apply `patches/03-excel-email.patch`: the Excel button (Email / Download) on the driver list.
4. `patches/04-desktop-score-sheet.patch`: the score sheet on computers, with sections side by side.
5. Write `src/helpers/offlineScores.tsx` to `helpers/offlineScores.tsx`. Then apply `patches/05-offline-scoring.patch`: taps are kept on the phone with no signal and sent when it's back, with a "No signal" notice.
6. `patches/06-home-screen.patch`: home-screen icon, full-screen launch, app name and colours. Before applying:
   - Draw the icon from `icon/icon.html` in the Floot preview (run_code_in_browser + `_floot.storageUpload`) at 512, 192 and 180px. Put the URLs in place of `__ICON_512_URL__`, `__ICON_192_URL__` and `__ICON_180_URL__`, and set it as the project icon too.
   - Check that Floot serves `static/manifest.webmanifest` at `/manifest.webmanifest`, and that it doesn't already add its own manifest.
7. Write `src/helpers/printSheets.tsx` to `helpers/printSheets.tsx`. Then apply `patches/07-print.patch`: a **Print** button on the driver list (standings, all score sheets, a blank sheet) and **Print score sheet** in the score sheet's ⋮ menu, with the single or double sided window from the original app. Letter paper: score sheets portrait, standings landscape. Needs 03 and 05 applied first.
8. `patches/08-edit-desktop-only.patch`: layouts can only be edited on a computer (mouse or trackpad). On phones and tablets the layout pencil button is hidden, and opening the edit page shows "Layouts are edited on a computer". Scoring, drivers, printing and Excel still work everywhere. Needs 01 applied first.

Then typecheck, check in the Floot preview (including going offline in the browser), checkpoint, and publish.

## Tests (run in `test/`, needs Node 23 or newer)
- `node offline-queue.test.ts`: the offline queue against a fake server. Covers no signal, reopening the app, a locked phone, a server error, the signal coming back, and a removed driver.
- `node make-sample.ts`: rebuilds `sample-scores.xlsx`.
- `node make-print-sample.ts` and `node make-app-sim.mjs sheets single|double` / `standings`: rebuild the print pages in `test/out/`. Print them to PDF with `msedge --headless=new --print-to-pdf=<file>.pdf <file>.html`.
- `node build-preview.mjs`: pastes the current print code into `preview.html`.
- `node apply-v4a.mjs <patch> <path> <file>`: checks that a patch applies (used to check 05 then 07 on the score sheet page).
- `test/excelExport.ts`, `test/offlineScores.ts` and `test/printSheets.ts` are copies of the `src/helpers` files with the imports pointed at local files. Re-copy them if the src files change.
