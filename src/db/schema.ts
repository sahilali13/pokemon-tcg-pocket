import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const cards = sqliteTable("cards", {
  id: text("id").primaryKey(),
  name: text("name"),
  type: text("type"),
  hp: integer("hp"),
  rarity: text("rarity"),
  stage: text("stage"),
  image_url: text("image_url"),
  game8_url: text("game8_url"),
  attacks: text("attacks"),
  retreat_cost: integer("retreat_cost"),
  created_at: text("created_at").default("CURRENT_TIMESTAMP"),
});

export const persons = sqliteTable("persons", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  created_at: text("created_at").default("CURRENT_TIMESTAMP"),
});

export const personCards = sqliteTable("person_cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person_id: integer("person_id")
    .notNull()
    .references(() => persons.id, { onDelete: "cascade" }),
  card_id: text("card_id")
    .notNull()
    .references(() => cards.id),
  quantity: integer("quantity").notNull().default(1),
  added_at: text("added_at").default("CURRENT_TIMESTAMP"),
});

export const decks = sqliteTable("decks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  card_hash: text("card_hash"),
  created_at: text("created_at").default("CURRENT_TIMESTAMP"),
});

export const deckCards = sqliteTable("deck_cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  deck_id: integer("deck_id")
    .notNull()
    .references(() => decks.id, { onDelete: "cascade" }),
  card_id: text("card_id")
    .notNull()
    .references(() => cards.id),
  quantity: integer("quantity").notNull().default(1),
});

export const packs = sqliteTable("packs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  expansion: text("expansion"),
  game8_url: text("game8_url"),
  created_at: text("created_at").default("CURRENT_TIMESTAMP"),
});

export const packCards = sqliteTable("pack_cards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pack_id: integer("pack_id")
    .notNull()
    .references(() => packs.id, { onDelete: "cascade" }),
  card_id: text("card_id")
    .notNull()
    .references(() => cards.id),
  is_exclusive: integer("is_exclusive").notNull().default(0),
});
