/** A short id for a new section, group, box or info field. Never reused, so old scores can't attach to it. */
export function newLayoutId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "")
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return "id-" + random.slice(0, 10);
}