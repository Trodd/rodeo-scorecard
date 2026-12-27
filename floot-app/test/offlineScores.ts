// Every score tap is kept on this phone first, then sent to the server in the order it was made.
// With no signal the taps wait here (they survive closing the app) and are sent when the signal is back.
import superjson from "superjson";
import type { ScoreChange } from "../endpoints/competitors/score_POST.schema";
import type { ScorecardDetail } from "./scoring.ts";

export type QueuedScore = { id: string; eventId: string; competitorId: string; key: string; change: ScoreChange; at: number };
export type OfflineScoreState = { queue: QueuedScore[]; sending: boolean; offline: boolean; blocked: string | null };
type Handlers = { onSaved?: (detail: ScorecardDetail) => void; onRejected?: (entry: QueuedScore, message: string) => void };

const STORAGE_KEY = "rodeo-score-queue-v1";
const listeners = new Set<() => void>();
let handlers: Handlers = {};

function load(): QueuedScore[] {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

let state: OfflineScoreState = {
  queue: typeof localStorage === "undefined" ? [] : load(),
  sending: false,
  offline: typeof navigator !== "undefined" && navigator.onLine === false,
  blocked: null,
};

function update(next: Partial<OfflineScoreState>) {
  state = { ...state, ...next };
  if (next.queue) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.queue));
    } catch {
      // Storage full or blocked: the taps still wait in memory while the app is open.
    }
  }
  listeners.forEach((listener) => listener());
}

/** One box (or score part) of one driver: a newer tap on it replaces the older one. */
function keyFor(competitorId: string, change: ScoreChange): string {
  if (change.kind === "checklist") return `${competitorId}:checklist:${change.categoryId}:${change.itemId}`;
  if (change.kind === "checkoff") return `${competitorId}:checkoff:${change.categoryId}`;
  return `${competitorId}:points:${change.partId}`;
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

function enqueue(eventId: string, competitorId: string, change: ScoreChange) {
  const key = keyFor(competitorId, change);
  // The newest tap goes last, so "check one" groups end up the way the judge left them.
  const queue = [...state.queue.filter((entry) => entry.key !== key), { id: newId(), eventId, competitorId, key, change, at: Date.now() }];
  update({ queue });
  void flush();
}

function remove(id: string) {
  update({ queue: state.queue.filter((entry) => entry.id !== id) });
}

async function errorMessage(response: Response): Promise<string> {
  try {
    return superjson.parse<{ error?: string }>(await response.text())?.error ?? `Error ${response.status}`;
  } catch {
    return `Error ${response.status}`;
  }
}

/** Sends waiting taps one by one. Stops at the first one that can't go yet and leaves the rest waiting. */
async function flush(): Promise<void> {
  if (state.sending || state.queue.length === 0) return;
  update({ sending: true });
  try {
    while (state.queue.length) {
      const entry = state.queue[0];
      let response: Response;
      try {
        response = await fetch("/_api/competitors/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: superjson.stringify({ competitorId: entry.competitorId, change: entry.change }),
        });
      } catch {
        update({ offline: true });
        return;
      }
      if (response.ok) {
        const detail = superjson.parse<ScorecardDetail>(await response.text());
        // Store the server's copy before dropping the tap, so the screen never flickers back.
        handlers.onSaved?.(detail);
        remove(entry.id);
        update({ offline: false, blocked: null });
        continue;
      }
      if (response.status === 401 || response.status === 429 || response.status >= 500) {
        // Locked phone, too many PIN tries, or a server hiccup: keep everything and try again later.
        update({ offline: false, blocked: await errorMessage(response) });
        return;
      }
      // 400 / 404: the driver was removed or the box is gone from the scorecard. This tap can never be saved.
      const message = await errorMessage(response);
      remove(entry.id);
      handlers.onRejected?.(entry, message);
    }
  } finally {
    update({ sending: false });
  }
}

function setOffline(offline: boolean) {
  if (state.offline !== offline) update({ offline });
  if (!offline) void flush();
}

export const offlineScores = {
  enqueue,
  flush,
  setOffline,
  keyFor,
  configure: (next: Handlers) => {
    handlers = next;
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state,
};
