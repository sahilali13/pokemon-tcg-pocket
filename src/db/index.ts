import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "pokemon.db");

const INIT_SQL = `
  CREATE TABLE IF NOT EXISTS cards (
    id TEXT PRIMARY KEY,
    name TEXT,
    type TEXT,
    hp INTEGER,
    rarity TEXT,
    stage TEXT,
    image_url TEXT,
    game8_url TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS persons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS person_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_id INTEGER NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
    card_id TEXT NOT NULL REFERENCES cards(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    UNIQUE(person_id, card_id)
  );

  CREATE TABLE IF NOT EXISTS decks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    card_hash TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS deck_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    deck_id INTEGER NOT NULL REFERENCES decks(id) ON DELETE CASCADE,
    card_id TEXT NOT NULL REFERENCES cards(id),
    quantity INTEGER NOT NULL DEFAULT 1 CHECK(quantity >= 1 AND quantity <= 2),
    UNIQUE(deck_id, card_id)
  );
`;

function createDb() {
  const sqlite = new Database(DB_PATH);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(INIT_SQL);

  const cols = sqlite.prepare("PRAGMA table_info(cards)").all() as { name: string }[];
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has("attacks")) {
    sqlite.exec("ALTER TABLE cards ADD COLUMN attacks TEXT");
  }
  if (!colNames.has("retreat_cost")) {
    sqlite.exec("ALTER TABLE cards ADD COLUMN retreat_cost INTEGER");
  }

  const pcCols = sqlite.prepare("PRAGMA table_info(person_cards)").all() as { name: string }[];
  const pcColNames = new Set(pcCols.map((c) => c.name));
  if (!pcColNames.has("added_at")) {
    sqlite.exec("ALTER TABLE person_cards ADD COLUMN added_at TEXT");
    sqlite.exec("UPDATE person_cards SET added_at = datetime('now') WHERE added_at IS NULL");
  }

  const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[];
  const tableNames = new Set(tables.map((t) => t.name));
  if (!tableNames.has("packs")) {
    sqlite.exec(`
      CREATE TABLE packs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        expansion TEXT,
        game8_url TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE pack_cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pack_id INTEGER NOT NULL REFERENCES packs(id) ON DELETE CASCADE,
        card_id TEXT NOT NULL REFERENCES cards(id),
        is_exclusive INTEGER NOT NULL DEFAULT 0,
        UNIQUE(pack_id, card_id)
      );
    `);
  }

  return drizzle(sqlite, { schema });
}

declare global {
  // eslint-disable-next-line no-var
  var __db: ReturnType<typeof createDb> | undefined;
  // eslint-disable-next-line no-var
  var __dbPath: string | undefined;
}

function getDb() {
  if (globalThis.__db && globalThis.__dbPath === DB_PATH && fs.existsSync(DB_PATH)) {
    return globalThis.__db;
  }
  globalThis.__db = createDb();
  globalThis.__dbPath = DB_PATH;
  return globalThis.__db;
}

export const db = getDb();
