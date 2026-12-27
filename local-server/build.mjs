// Builds the Floot app so it can run on this computer.
//   dist/public  - the web app (pages, components, styles) phones and browsers load
//   dist/server.mjs - the endpoints plus a small web server
// The app code itself is not changed: it is read from the folder above this one.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "..");
const gen = path.join(here, ".gen");
const dist = path.join(here, "dist");
const pub = path.join(dist, "public");
const rel = (from, to) => {
  const r = path.relative(from, to).split(path.sep).join("/");
  return r.startsWith(".") ? r : "./" + r;
};

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(gen, { recursive: true });
fs.mkdirSync(path.join(pub, "assets"), { recursive: true });

// ── Pages → routes ─────────────────────────────────────────────────────────
// Floot names pages by URL: _index = "/", "event.$eventId" = "/event/:eventId".
const pages = fs
  .readdirSync(path.join(app, "pages"))
  .filter((f) => f.endsWith(".tsx") && !f.endsWith(".pageLayout.tsx") && !f.endsWith(".spec.tsx"))
  .map((f) => f.slice(0, -4));
const urlOf = (name) =>
  name === "_index"
    ? "/"
    : "/" + name.replace(/\._index$/, "").split(".").map((s) => (s.startsWith("$") ? ":" + s.slice(1) : s)).join("/");

let client = `import "${rel(gen, path.join(here, "floot-shell.css"))}";
import "${rel(gen, path.join(app, "base.css"))}";
import { StrictMode, type ComponentType, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider, Outlet, Navigate } from "react-router";
import { GlobalContextProviders } from "${rel(gen, path.join(app, "components/_globalContextProviders"))}";
type Layout = ComponentType<{ children: ReactNode }>;
const wrap = (Page: ComponentType, layouts: Layout[]) => {
  let node: ReactNode = <Page />;
  for (const L of [...layouts].reverse()) node = <L>{node}</L>;
  return node;
};
`;
const routes = [];
pages.forEach((name, i) => {
  client += `import Page${i} from "${rel(gen, path.join(app, "pages", name))}";\n`;
  const layoutFile = path.join(app, "pages", name + ".pageLayout.tsx");
  if (fs.existsSync(layoutFile)) {
    client += `import layouts${i} from "${rel(gen, path.join(app, "pages", name + ".pageLayout"))}";\n`;
  } else client += `const layouts${i}: Layout[] = [];\n`;
  routes.push(`{ path: ${JSON.stringify(urlOf(name))}, element: wrap(Page${i}, layouts${i}) }`);
});
client += `
const router = createBrowserRouter([
  {
    element: (
      <GlobalContextProviders>
        <Outlet />
      </GlobalContextProviders>
    ),
    children: [
      ${routes.join(",\n      ")},
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
`;
fs.writeFileSync(path.join(gen, "client.tsx"), client);

// ── Endpoints → API routes ─────────────────────────────────────────────────
// endpoints/scorecards/get_GET.ts = GET /_api/scorecards/get
const endpointFiles = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/_(GET|POST)\.ts$/.test(entry.name)) endpointFiles.push(full);
  }
};
walk(path.join(app, "endpoints"));
let serverRoutes = `import * as middleware from "${rel(gen, path.join(app, "endpoints/_middleware"))}";\nexport { middleware };\nexport const routes: Record<string, (request: Request) => Promise<Response>> = {};\n`;
endpointFiles.forEach((file, i) => {
  const route = rel(path.join(app, "endpoints"), file).replace(/^\.\//, "").replace(/\.ts$/, "");
  const m = route.match(/^(.*)_(GET|POST)$/);
  serverRoutes += `import { handle as h${i} } from "${rel(gen, file.replace(/\.ts$/, ""))}";\nroutes[${JSON.stringify(`${m[2]} ${m[1]}`)}] = h${i};\n`;
});
fs.writeFileSync(path.join(gen, "routes.ts"), serverRoutes);

// ── Swap the Floot-only pieces for local ones ──────────────────────────────
const helpersDb = path.join(app, "helpers", "db");
const localShims = {
  name: "local-shims",
  setup(build) {
    build.onResolve({ filter: /^@floot\/realtime$/ }, () => ({ path: path.join(here, "shims", "floot-realtime.ts") }));
    build.onResolve({ filter: /(^|\/)db$/ }, (args) =>
      path.resolve(args.resolveDir, args.path) === helpersDb ? { path: path.join(here, "shims", "db.ts") } : undefined,
    );
  },
};

const common = {
  bundle: true,
  jsx: "automatic",
  nodePaths: [path.join(here, "node_modules")],
  logLevel: "warning",
  absWorkingDir: here,
};

await esbuild.build({
  ...common,
  entryPoints: { app: path.join(gen, "client.tsx") },
  outdir: path.join(pub, "assets"),
  format: "esm",
  platform: "browser",
  target: ["es2020", "safari15"],
  minify: true,
  sourcemap: true,
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".png": "file", ".svg": "file", ".woff2": "file" },
});

await esbuild.build({
  ...common,
  entryPoints: [path.join(here, "server.ts")],
  outfile: path.join(dist, "server.mjs"),
  format: "esm",
  platform: "node",
  target: "node20",
  packages: "external",
  plugins: [localShims],
  sourcemap: "inline",
});

// ── The page shell and static files ────────────────────────────────────────
const stamp = Date.now().toString(36);
fs.writeFileSync(
  path.join(pub, "index.html"),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Rodeo Scorecard</title>
    <link rel="icon" type="image/png" href="/_cdn/static/6fe0ceca-64ec-4366-923e-33924f80fcd0-rodeo-icon-512.png" />
    <meta name="theme-color" content="#17251f" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Rodeo" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black" />
    <link rel="stylesheet" href="/assets/app.css?v=${stamp}" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/assets/app.js?v=${stamp}"></script>
  </body>
</html>
`,
);
// static/manifest.json → /manifest.json (skip Floot's dev-only notes)
for (const entry of fs.readdirSync(path.join(app, "static"), { withFileTypes: true })) {
  if (entry.isFile()) fs.copyFileSync(path.join(app, "static", entry.name), path.join(pub, entry.name));
}
// App icons, at the same addresses the live app uses
fs.cpSync(path.join(here, "public"), pub, { recursive: true });

console.log(`Built ${pages.length} pages and ${endpointFiles.length} endpoints.`);
