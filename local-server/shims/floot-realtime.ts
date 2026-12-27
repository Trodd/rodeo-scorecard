// Stands in for @floot/realtime when the app runs on this computer.
// The server keeps the open sockets in memory and pushes the same messages
// Floot's realtime service does, so every judge on this Wi-Fi sees changes live.
import { AsyncLocalStorage } from "node:async_hooks";
import crypto from "node:crypto";
import type { WebSocket } from "ws";
import { queryChannel } from "../../helpers/realtimeLive";

type Fail = { ok: false; error: { message: string } };

// The address the browser used for this request, so the socket goes to the same host.
export const requestContext = new AsyncLocalStorage<{ origin: string }>();

const tokens = new Map<string, { userId: string; channels: string[]; expires: number }>();
const sockets = new Set<LocalSocket>();

interface LocalSocket {
  ws: WebSocket;
  userId: string;
  grants: string[];
  channels: Set<string>;
}

function granted(grants: string[], channel: string): boolean {
  return grants.some((grant) => {
    if (grant === channel) return true;
    if (grant.endsWith(":*")) return channel.startsWith(grant.slice(0, -1));
    return false;
  });
}

function deliver(channel: string, data: unknown): number {
  const text = JSON.stringify({ channel, data });
  let delivered = 0;
  for (const socket of sockets) {
    if (!socket.channels.has(channel)) continue;
    try {
      socket.ws.send(text);
      delivered++;
    } catch {}
  }
  return delivered;
}

export async function publish(channel: string, data: unknown): Promise<{ ok: true; delivered: number } | Fail> {
  return { ok: true, delivered: deliver(channel, data) };
}

export async function publishQuery(queryKey: readonly unknown[], data: unknown) {
  // Same as Floot: superjson-free JSON, so turn Dates into strings the way JSON does.
  return publish(queryChannel(queryKey), { __floot: "query", data: JSON.parse(JSON.stringify(data)) });
}

export async function invalidateQuery(queryKey: readonly unknown[]) {
  return publish(queryChannel(queryKey), { __floot: "invalidate" });
}

export async function createToken(options: { userId: string; channels: string[]; ttlSeconds?: number }) {
  const token = crypto.randomBytes(24).toString("base64url");
  const ttl = (options.ttlSeconds ?? 3600) * 1000;
  tokens.set(token, { userId: options.userId, channels: options.channels, expires: Date.now() + ttl });
  for (const [key, value] of tokens) if (value.expires < Date.now()) tokens.delete(key);
  const origin = requestContext.getStore()?.origin ?? "http://localhost";
  const wssEndpoint = origin.replace(/^http/, "ws") + "/_realtime";
  return { ok: true as const, token, wssEndpoint, expiresAt: Date.now() + ttl };
}

export async function lastSeen(_channel: string, _userIds: string[]) {
  return { ok: true as const, lastSeen: {} as Record<string, number> };
}

/** Called by the server for each socket opened on /_realtime?token=... */
export function acceptSocket(ws: WebSocket, token: string | null): void {
  const entry = token ? tokens.get(token) : undefined;
  if (!entry || entry.expires < Date.now()) {
    ws.close(4001, "bad token");
    return;
  }
  const socket: LocalSocket = { ws, userId: entry.userId, grants: entry.channels, channels: new Set() };
  sockets.add(socket);
  ws.on("close", () => sockets.delete(socket));
  ws.on("error", () => sockets.delete(socket));
  ws.on("message", (raw) => {
    let msg: { action?: string; channel?: string; id?: unknown };
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    const reply = (obj: unknown) => {
      try {
        ws.send(JSON.stringify(obj));
      } catch {}
    };
    if (msg.action === "ping") return reply({ pong: msg.id ?? null });
    if (typeof msg.channel !== "string") return;
    if (msg.action === "subscribe") {
      if (!granted(socket.grants, msg.channel)) {
        return reply({ subscription: { channel: msg.channel, id: msg.id, status: "refused", reason: "not_granted" } });
      }
      if (socket.channels.size >= 256 && !socket.channels.has(msg.channel)) {
        return reply({ subscription: { channel: msg.channel, id: msg.id, status: "refused", reason: "limit_reached" } });
      }
      socket.channels.add(msg.channel);
      return reply({ subscription: { channel: msg.channel, id: msg.id, status: "ok" } });
    }
    if (msg.action === "unsubscribe") {
      socket.channels.delete(msg.channel);
      return reply({ subscription: { channel: msg.channel, id: msg.id, status: "unsubscribed" } });
    }
  });
}
