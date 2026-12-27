// Runs the Rodeo Scorecard on this computer so phones on the same Wi-Fi can use it.
// Same app code as the live Floot app; the scores are kept in local-server/data.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import superjson from "superjson";
import { routes, middleware } from "./.gen/routes";
import { acceptSocket, requestContext } from "./shims/floot-realtime";
import { dbReady } from "./shims/db";

const here = path.dirname(fileURLToPath(import.meta.url)); // local-server/dist
const publicDir = path.join(here, "public");
const PORT = Number(process.env.RODEO_PORT ?? 8322);

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function matches(pattern: string, route: string): boolean {
  if (pattern.endsWith("/*")) return route.startsWith(pattern.slice(0, -1));
  return pattern === route;
}

function errorResponse(status: number, message: string): Response {
  return new Response(superjson.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function readBody(req: http.IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function clientIp(req: http.IncomingMessage): string {
  return (req.socket.remoteAddress ?? "unknown").replace(/^::ffff:/, "");
}

async function handleApi(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
  const route = url.pathname.replace(/^\/_api\//, "").replace(/\/$/, "");
  const method = req.method === "HEAD" ? "GET" : (req.method ?? "GET");
  const handler = routes[`${method} ${route}`];
  let response: Response;
  const origin = `http://${req.headers.host ?? `localhost:${PORT}`}`;

  if (!handler) {
    response = errorResponse(404, "Not found");
  } else {
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) continue;
      headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    }
    headers.set("x-floot-client-ip", clientIp(req));
    const body = method === "GET" ? undefined : await readBody(req);
    const request = new Request(new URL(url.pathname + url.search, origin), { method, headers, body });
    try {
      response = await requestContext.run({ origin }, async () => {
        const skip = (middleware.except ?? []).some((pattern: string) => matches(pattern, route));
        if (!skip && middleware.before) {
          const early = await middleware.before(request.clone());
          if (early) return early;
        }
        return handler(request);
      });
    } catch (error) {
      console.error(`Endpoint ${route} failed`, error);
      response = errorResponse(500, error instanceof Error ? error.message : "Something went wrong.");
    }
  }

  const out: Record<string, string | string[]> = {};
  response.headers.forEach((value, key) => {
    if (key !== "set-cookie") out[key] = value;
  });
  // Plain http on the Wi-Fi: a "Secure" cookie would never come back, so drop that flag.
  const cookies = response.headers.getSetCookie().map((c) => c.replace(/;\s*Secure/gi, ""));
  if (cookies.length) out["set-cookie"] = cookies;
  if (!out["content-type"]) out["content-type"] = "application/json";
  out["cache-control"] = "no-store";
  res.writeHead(response.status, out);
  res.end(req.method === "HEAD" ? undefined : Buffer.from(await response.arrayBuffer()));
}

function serveStatic(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
  let file = path.normalize(path.join(publicDir, decodeURIComponent(url.pathname)));
  if (!file.startsWith(publicDir)) {
    res.writeHead(403).end();
    return;
  }
  let isPage = false;
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // Anything that is not a file is an app page (/event/abc...): send the app.
    if (path.extname(url.pathname)) {
      res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
      return;
    }
    file = path.join(publicDir, "index.html");
    isPage = true;
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, {
    "content-type": types[ext] ?? "application/octet-stream",
    "cache-control": isPage || ext === ".html" ? "no-cache" : "public, max-age=3600",
  });
  if (req.method === "HEAD") res.end();
  else fs.createReadStream(file).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://local");
  if (url.pathname.startsWith("/_api/")) {
    handleApi(req, res, url).catch((error) => {
      console.error(error);
      if (!res.headersSent) res.writeHead(500, { "content-type": "application/json" });
      res.end(superjson.stringify({ error: "Something went wrong." }));
    });
    return;
  }
  serveStatic(req, res, url);
});

const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "/", "http://local");
  if (url.pathname !== "/_realtime") {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => acceptSocket(ws, url.searchParams.get("token")));
});

function wifiAddresses(): string[] {
  const found: string[] = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    if (/vEthernet|VirtualBox|VMware|WSL|Hyper-V|Loopback/i.test(name)) continue;
    for (const a of list ?? []) {
      if (a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254.")) found.push(a.address);
    }
  }
  return found;
}

await dbReady;
server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(`\nPort ${PORT} is already in use. Is the Floot app already running in another window?`);
  } else console.error(error);
  process.exit(1);
});
server.listen(PORT, "0.0.0.0", () => {
  const local = `http://localhost:${PORT}`;
  console.log("");
  console.log("  Rodeo Scorecard (Floot app) is running on this computer.");
  console.log("");
  console.log(`  On this computer:  ${local}`);
  for (const ip of wifiAddresses()) console.log(`  Phones on Wi-Fi:   http://${ip}:${PORT}`);
  console.log("");
  console.log("  Scores here are saved on this computer only (local-server\\data),");
  console.log("  separate from the live app at rodeoscoreboard.floot.app.");
  console.log("  Close this window to stop the app.");
  console.log("");
  if (process.env.RODEO_OPEN !== "0" && process.platform === "win32") {
    spawn("cmd", ["/c", "start", "", local], { detached: true, stdio: "ignore" }).unref();
  }
});
