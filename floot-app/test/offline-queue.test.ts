// Tests the offline score queue against a fake server and fake phone storage.
// Run from rodeo-staging/test:  node offline-queue.test.ts
import assert from "node:assert/strict";
import superjson from "superjson";

// ---- fake phone storage + signal ----
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};
Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });

// ---- fake server: applies taps like endpoints/competitors/score_POST.ts ----
type Mode = "offline" | "ok" | "401" | "500";
let mode: Mode = "offline";
const sent: string[] = [];
const removedDrivers = new Set<string>();
const server: Record<string, Record<string, boolean>> = {}; // competitorId -> lane checks
const pickOne = ["left", "right"];
(globalThis as any).fetch = async (_url: string, init: { body: string }) => {
  if (mode === "offline") throw new TypeError("Failed to fetch");
  const body = superjson.parse<any>(init.body);
  if (mode === "401") return new Response(superjson.stringify({ error: "Enter the judge PIN to continue." }), { status: 401 });
  if (mode === "500") { mode = "ok"; return new Response(superjson.stringify({ error: "Could not save that score." }), { status: 500 }); }
  if (removedDrivers.has(body.competitorId)) return new Response(superjson.stringify({ error: "This driver was removed." }), { status: 404 });
  const { change } = body;
  sent.push(`${body.competitorId}:${change.itemId ?? change.partId}=${change.checked ?? change.value}`);
  const checks = (server[body.competitorId] ??= {});
  if (change.kind === "checklist") {
    checks[change.itemId] = change.checked;
    if (change.checked && pickOne.includes(change.itemId)) for (const id of pickOne) if (id !== change.itemId) checks[id] = false;
  }
  const detail = { scorecard: { id: "ev1", updatedAt: new Date().toISOString() }, competitors: [] };
  return new Response(superjson.stringify(detail), { status: 200 });
};

const lane = (itemId: string, checked: boolean) => ({ kind: "checklist" as const, categoryId: "course", itemId, checked });
const tick = () => new Promise((r) => setTimeout(r, 20));
let module = 0;
const fresh = async () => (await import(`./offlineScores.ts?v=${++module}`)).offlineScores;

// 1. No signal: taps are kept, newest tap per box wins and moves to the end.
let q = await fresh();
const saved: string[] = [];
const rejected: string[] = [];
q.configure({ onSaved: (d: any) => saved.push(d.scorecard.id), onRejected: (e: any, m: string) => rejected.push(`${e.competitorId}: ${m}`) });
q.enqueue("ev1", "sam", lane("left", true));
q.enqueue("ev1", "sam", lane("right", true));
q.enqueue("ev1", "sam", lane("left", true)); // judge changed their mind back to left
q.enqueue("ev1", "sam", { kind: "points", categoryId: "time", partId: "time", value: 12.5 });
await tick();
assert.equal(q.getSnapshot().offline, true, "should notice there is no signal");
assert.deepEqual(q.getSnapshot().queue.map((e: any) => e.key), ["sam:checklist:course:right", "sam:checklist:course:left", "sam:points:time"]);
assert.equal(JSON.parse(store.get("rodeo-score-queue-v1")!).length, 3, "kept in phone storage");
console.log("✓ no signal: 4 taps kept as 3 (newest per box), saved to phone storage");

// 2. App closed and reopened with no signal: taps are still there.
q = await fresh();
q.configure({ onSaved: (d: any) => saved.push(d.scorecard.id), onRejected: (e: any, m: string) => rejected.push(`${e.competitorId}: ${m}`) });
assert.equal(q.getSnapshot().queue.length, 3);
console.log("✓ reopened the app: the 3 waiting taps are still there");

// 3. Locked phone (PIN): nothing is lost, taps wait.
mode = "401";
await q.flush();
assert.equal(q.getSnapshot().queue.length, 3);
assert.match(q.getSnapshot().blocked ?? "", /PIN/);
console.log("✓ phone locked: taps wait, notice says to enter the PIN");

// 4. Server hiccup (500) then signal is fine: everything goes, in order.
mode = "500";
await q.flush(); // the 500 stops this round
assert.equal(q.getSnapshot().queue.length, 3);
q.setOffline(false); // signal back -> flush
await tick();
assert.equal(q.getSnapshot().queue.length, 0, "all sent");
assert.deepEqual(sent, ["sam:right=true", "sam:left=true", "sam:time=12.5"]);
assert.deepEqual(server.sam, { left: true, right: false }, "server ends with Lane left checked, like the judge left it");
assert.equal(saved.length, 3);
assert.equal(JSON.parse(store.get("rodeo-score-queue-v1")!).length, 0, "phone storage cleared");
console.log("✓ signal back: sent in order, server matches what the judge tapped, storage cleared");

// 5. A driver removed by another judge while this phone was offline: that tap is dropped with a message, the rest still go.
mode = "offline";
q.enqueue("ev1", "chris", lane("left", true));
q.enqueue("ev1", "jamie", lane("right", true));
await tick();
removedDrivers.add("chris");
mode = "ok";
await q.flush();
assert.equal(q.getSnapshot().queue.length, 0);
assert.deepEqual(rejected, ["chris: This driver was removed."]);
assert.deepEqual(server.jamie, { right: true, left: false });
console.log("✓ removed driver: that tap dropped with a message, other taps still saved");

console.log("\nAll offline queue tests passed.");
