// Backend only: the judge PIN lock.
// The PIN is chosen in the app the first time it opens. Only a salted scrypt hash is
// stored. A phone that typed the right PIN gets a signed cookie that lasts 30 days;
// the signing secret is replaced whenever the PIN changes, which signs every phone out.
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { db } from "./db";

const COOKIE = "rodeo_judge";
const SETTING_KEY = "judge_pin";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const WINDOW_MINUTES = 15;
const MAX_FAILURES = 8;

type PinRecord = { salt: string; hash: string; secret: string };

async function record(): Promise<PinRecord | null> {
  const row = await db.selectFrom("appSettings").select("value").where("key", "=", SETTING_KEY).executeTakeFirst();
  return row ? (JSON.parse(row.value) as PinRecord) : null;
}

function hashPin(pin: string, salt: string): string {
  return scryptSync(pin.trim(), salt, 32).toString("hex");
}

function newRecord(pin: string): PinRecord {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: hashPin(pin, salt), secret: randomBytes(32).toString("hex") };
}

function sameText(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

function sign(secret: string, expires: number): string {
  return createHmac("sha256", secret).update(String(expires)).digest("hex");
}

function cookieValue(request: Request): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE) return rest.join("=");
  }
  return null;
}

async function status(request: Request): Promise<{ pinSet: boolean; unlocked: boolean }> {
  const saved = await record();
  if (!saved) return { pinSet: false, unlocked: false };
  const token = cookieValue(request);
  if (!token) return { pinSet: true, unlocked: false };
  const [expiresText, signature] = token.split(".");
  const expires = Number(expiresText);
  if (!Number.isFinite(expires) || expires < Date.now() / 1000 || !signature) return { pinSet: true, unlocked: false };
  return { pinSet: true, unlocked: sameText(signature, sign(saved.secret, expires)) };
}

async function pinMatches(attempt: string): Promise<boolean> {
  const saved = await record();
  if (!saved) return false;
  return sameText(hashPin(attempt, saved.salt), saved.hash);
}

/** Sets the very first PIN. Returns false when a PIN already exists. */
async function setFirstPin(pin: string): Promise<boolean> {
  const inserted = await db
    .insertInto("appSettings")
    .values({ key: SETTING_KEY, value: JSON.stringify(newRecord(pin)) })
    .onConflict((oc) => oc.column("key").doNothing())
    .returning("key")
    .executeTakeFirst();
  return Boolean(inserted);
}

/** Replaces the PIN and signs every phone out. */
async function changePin(pin: string): Promise<void> {
  await db
    .updateTable("appSettings")
    .set({ value: JSON.stringify(newRecord(pin)), updatedAt: new Date() })
    .where("key", "=", SETTING_KEY)
    .execute();
}

async function unlockCookie(): Promise<string> {
  const saved = await record();
  if (!saved) throw new Error("No judge PIN is set");
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS;
  return `${COOKIE}=${expires}.${sign(saved.secret, expires)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}`;
}

function lockCookie(): string {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function clientIp(request: Request): string {
  return request.headers.get("x-floot-client-ip") ?? "unknown";
}

/** True when this phone guessed wrong too often in the last few minutes. */
async function tooManyFailures(request: Request): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000);
  const recent = await db
    .selectFrom("pinAttempts")
    .select((eb) => eb.fn.countAll<number>().as("count"))
    .where("ip", "=", clientIp(request))
    .where("attemptedAt", ">", since)
    .executeTakeFirst();
  return Number(recent?.count ?? 0) >= MAX_FAILURES;
}

async function recordFailure(request: Request): Promise<void> {
  await db.insertInto("pinAttempts").values({ ip: clientIp(request) }).execute();
  await db.deleteFrom("pinAttempts").where("attemptedAt", "<", new Date(Date.now() - 24 * 60 * 60 * 1000)).execute();
}

async function clearFailures(request: Request): Promise<void> {
  await db.deleteFrom("pinAttempts").where("ip", "=", clientIp(request)).execute();
}

export const judgeSession = {
  waitMinutes: WINDOW_MINUTES,
  status,
  pinMatches,
  setFirstPin,
  changePin,
  unlockCookie,
  lockCookie,
  tooManyFailures,
  recordFailure,
  clearFailures,
};