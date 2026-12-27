// Stands in for helpers/db.tsx when the app runs on this computer.
// Floot's live app uses its hosted Postgres; here the same queries run on
// PGlite (Postgres compiled to WebAssembly), stored in local-server/data.
// Nothing here talks to the live app, so its scores stay separate.
import fs from "node:fs";
import path from "node:path";
import { PGlite, types } from "@electric-sql/pglite";
import { CamelCasePlugin, Kysely, PostgresDialect } from "kysely";
import { kyselyIdentifierOverrides, type DB } from "../../helpers/schema";

const DATA_DIR = process.env.RODEO_DATA_DIR ?? path.join(process.cwd(), "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

// Match what the live app's driver hands back: int8 and numeric as text.
const pg = new PGlite(DATA_DIR, {
  parsers: {
    [types.INT8]: (value: string) => value,
    [types.NUMERIC]: (value: string) => value,
  },
});

const ready = (async () => {
  await pg.waitReady;
  await pg.exec(`
    DO $$ BEGIN
      CREATE TYPE scoring_mode AS ENUM ('penalties', 'points');
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;
    DO $$ BEGIN
      CREATE TYPE score_entry_mode AS ENUM ('checkoffs', 'points');
    EXCEPTION WHEN duplicate_object THEN NULL; END $$;

    CREATE TABLE IF NOT EXISTS app_settings (
      key text PRIMARY KEY,
      value text NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS pin_attempts (
      id int8 GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      ip text NOT NULL,
      attempted_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS scorecards (
      id text PRIMARY KEY,
      title text NOT NULL,
      event_name text NOT NULL DEFAULT '',
      competitor_label text NOT NULL DEFAULT 'Driver',
      scoring_mode scoring_mode NOT NULL DEFAULT 'points',
      score_entry_mode score_entry_mode NOT NULL DEFAULT 'points',
      starting_score numeric NOT NULL DEFAULT 0,
      point_unit text,
      instructions text NOT NULL DEFAULT '',
      fields jsonb NOT NULL DEFAULT '[]'::jsonb,
      categories jsonb NOT NULL DEFAULT '[]'::jsonb,
      is_template boolean NOT NULL DEFAULT false,
      layout_version integer NOT NULL DEFAULT 1,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS competitors (
      id text PRIMARY KEY,
      scorecard_id text NOT NULL REFERENCES scorecards(id) ON DELETE CASCADE,
      name text NOT NULL,
      info jsonb NOT NULL DEFAULT '{}'::jsonb,
      scores jsonb NOT NULL DEFAULT '{}'::jsonb,
      checks jsonb NOT NULL DEFAULT '{}'::jsonb,
      checklist_checks jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS competitors_scorecard_id ON competitors (scorecard_id);
    CREATE INDEX IF NOT EXISTS pin_attempts_ip ON pin_attempts (ip, attempted_at);
  `);

  // First run: start with the same blank layouts the live app has.
  const { rows } = await pg.query<{ n: string }>("SELECT count(*) AS n FROM scorecards");
  if (Number(rows[0]?.n ?? 0) === 0) {
    const file = process.env.RODEO_TEMPLATES ?? path.join(process.cwd(), "templates.json");
    const templates = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
    for (const t of templates) {
      await pg.query(
        `INSERT INTO scorecards (id, title, event_name, competitor_label, scoring_mode, score_entry_mode,
           starting_score, point_unit, instructions, fields, categories, is_template, layout_version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true, $12) ON CONFLICT (id) DO NOTHING`,
        [
          t.id, t.title, t.event_name ?? "", t.competitor_label ?? "Driver", t.scoring_mode ?? "points",
          t.score_entry_mode ?? "points", t.starting_score ?? "0", t.point_unit ?? null, t.instructions ?? "",
          t.fields ?? [], t.categories ?? [], t.layout_version ?? 1,
        ],
      );
    }
    if (templates.length) console.log(`Added ${templates.length} blank layouts to the new local database.`);
  }
})();

// PGlite runs one query at a time, so the "pool" is a queue with one client.
let queue: Promise<unknown> = Promise.resolve();
function run<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
}

const client = {
  async query(sql: string, parameters: readonly unknown[]) {
    await ready;
    const result = await run(() => pg.query(sql, parameters as unknown[]));
    const command = (sql.trim().match(/^\w+/)?.[0] ?? "SELECT").toUpperCase();
    return {
      command,
      rowCount: result.affectedRows ?? result.rows.length,
      rows: result.rows,
    };
  },
  release() {},
};

class FlootCamelCasePlugin extends CamelCasePlugin {
  protected override snakeCase(str: string): string {
    return kyselyIdentifierOverrides[str] ?? super.snakeCase(str);
  }
}

export const db = new Kysely<DB>({
  plugins: [new FlootCamelCasePlugin({ maintainNestedObjectKeys: true })],
  dialect: new PostgresDialect({
    pool: {
      connect: async () => client,
      end: async () => {
        await pg.close();
      },
    } as never,
  }),
});

export const dbReady = ready;
