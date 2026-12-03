import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, uniqueIndex } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Quote storage keeps deduplication independent of display text/source formatting. */
export const quoteCatalog = mysqlTable(
  "quote_catalog",
  {
    id: int("id").autoincrement().primaryKey(),
    text: text("text").notNull(),
    fingerprint: varchar("fingerprint", { length: 64 }).notNull(),
    author: varchar("author", { length: 255 }).notNull(),
    category: varchar("category", { length: 64 }).notNull(),
    source: varchar("source", { length: 512 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("quote_catalog_fingerprint_unique").on(table.fingerprint)],
);
export type QuoteRecord = typeof quoteCatalog.$inferSelect;
export type InsertQuoteRecord = typeof quoteCatalog.$inferInsert;
