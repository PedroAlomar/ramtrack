import {
  bigint,
  date,
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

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

/** Tiendas y referencias internacionales que se comparan en el observatorio. */
export const stores = mysqlTable("stores", {
  id: varchar("id", { length: 48 }).primaryKey(),
  name: varchar("name", { length: 96 }).notNull(),
  kind: mysqlEnum("kind", ["local", "marketplace", "international"]).notNull(),
  url: varchar("url", { length: 255 }).notNull(),
  accent: varchar("accent", { length: 16 }).notNull(),
  rating: decimal("rating", { precision: 3, scale: 2 }).notNull(),
  notes: text("notes"),
});

/** Oferta puntual relevada (o modelada) de un modelo de memoria en una tienda. */
export const ramOffers = mysqlTable(
  "ram_offers",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    storeId: varchar("storeId", { length: 48 }).notNull(),
    productName: varchar("productName", { length: 160 }).notNull(),
    brand: varchar("brand", { length: 48 }).notNull(),
    memoryType: mysqlEnum("memoryType", ["DDR4", "DDR5"]).notNull(),
    capacityGb: int("capacityGb").notNull(),
    modules: int("modules").notNull(),
    speedMhz: int("speedMhz").notNull(),
    priceArs: int("priceArs").notNull(),
    priceUsd: decimal("priceUsd", { precision: 10, scale: 2 }).notNull(),
    stock: int("stock").notNull(),
    quality: mysqlEnum("quality", ["relevado", "modelado"]).notNull(),
    url: varchar("url", { length: 255 }).notNull(),
    updatedAt: date("updatedAt", { mode: "string" }).notNull(),
  },
  table => ({
    storeIdx: index("ram_offers_store_idx").on(table.storeId),
    typeIdx: index("ram_offers_type_idx").on(table.memoryType),
  }),
);

/** Serie mensual de precios por tienda y familia de producto. */
export const priceHistory = mysqlTable(
  "price_history",
  {
    id: int("id").autoincrement().primaryKey(),
    storeId: varchar("storeId", { length: 48 }).notNull(),
    family: varchar("family", { length: 24 }).notNull(),
    month: varchar("month", { length: 7 }).notNull(),
    priceArs: int("priceArs").notNull(),
    priceUsd: decimal("priceUsd", { precision: 10, scale: 2 }).notNull(),
  },
  table => ({
    storeMonthIdx: index("price_history_store_month_idx").on(table.storeId, table.month),
    familyIdx: index("price_history_family_idx").on(table.family),
  }),
);

/** Cotizaciones mensuales de referencia del dólar en Argentina. */
export const fxRates = mysqlTable("fx_rates", {
  month: varchar("month", { length: 7 }).primaryKey(),
  official: decimal("official", { precision: 10, scale: 2 }).notNull(),
  blue: decimal("blue", { precision: 10, scale: 2 }).notNull(),
  card: decimal("card", { precision: 10, scale: 2 }).notNull(),
  mep: decimal("mep", { precision: 10, scale: 2 }).notNull(),
});

/** Ventas estimadas por tienda y mes (unidades y facturación). */
export const salesEstimates = mysqlTable(
  "sales_estimates",
  {
    id: int("id").autoincrement().primaryKey(),
    storeId: varchar("storeId", { length: 48 }).notNull(),
    month: varchar("month", { length: 7 }).notNull(),
    units: int("units").notNull(),
    revenueArs: bigint("revenueArs", { mode: "number" }).notNull(),
  },
  table => ({
    salesMonthIdx: index("sales_estimates_month_idx").on(table.month),
  }),
);

export type Store = typeof stores.$inferSelect;
export type RamOffer = typeof ramOffers.$inferSelect;
export type PriceHistory = typeof priceHistory.$inferSelect;
export type FxRate = typeof fxRates.$inferSelect;
export type SalesEstimate = typeof salesEstimates.$inferSelect;
