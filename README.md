# Rodeo Scorecard: Floot app

This is the full code of the phone app that runs live at
**https://rodeoscoreboard.floot.app** (built on [Floot](https://floot.com)).
Judges type a shared judge PIN once on each phone, pick an event, add drivers
and score them. Every judge sees the same scores live.

The original web app (no Floot) is still on the `gh-pages` branch and on
GitHub Pages.

## Run it on this computer

Double-click **`Start Floot App.bat`**.

- The first time, it downloads the packages it needs (needs internet, takes about a minute).
- It builds the app from the code in this folder and starts it at `http://localhost:8322`.
- The window shows a `http://192.168...:8322` address. Phones on the same Wi-Fi open that address.
- Windows Firewall may ask whether Node.js can use the network the first time. Allow it on
  **Private networks**, or phones can't reach it.
- Close the window to stop the app.

The local copy keeps its own scores in `local-server/data`. It never talks to the live
Floot app, so scores entered here don't show up there (and the other way around).
The first time it opens it asks you to choose a judge PIN for this computer, and it starts with the
same four blank layouts as the live app. To start over, close the app and delete `local-server/data`.

Change the port with the `RODEO_PORT` environment variable (default 8322; the original app uses 8321,
so both can run at once).

## Folders

| Folder | What's in it |
| --- | --- |
| `pages/`, `components/`, `helpers/`, `endpoints/`, `static/`, `base.css` | The app, exactly as it is on Floot |
| `local-server/` | Runs that same code on this computer (see below) |
| `staging/` | The tools used to build and test changes before sending them to Floot: patches, the look-alike `preview.html`, `Run Preview.bat`, the print and Excel tests |

## How the local server works

`local-server/build.mjs` bundles the pages for the browser and the endpoints for Node with esbuild.
It swaps out the two parts that only exist on Floot:

- **Database**: `shims/db.ts` uses [PGlite](https://pglite.dev) (Postgres in WebAssembly) in place of
  Floot's hosted Postgres. It creates the same tables on first run and fills in the layouts from
  `templates.json`.
- **Live updates**: `shims/floot-realtime.ts` stands in for `@floot/realtime`. The server holds the
  phones' WebSocket connections and pushes each score change to the other judges, using the same
  messages as Floot.

`server.ts` serves the app and the `/_api/...` endpoints and runs the judge-PIN check, the same way
Floot does. The PIN cookie works over plain `http://` on the Wi-Fi.
