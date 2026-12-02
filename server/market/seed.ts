import { sql } from "drizzle-orm";
import { getDb } from "../db";
import { fxRates, priceHistory, ramOffers, salesEstimates, stores } from "../../drizzle/schema";
import { STORES } from "../../shared/market";
import { FX_SERIES, HISTORY, OFFERS, SALES } from "./data";

function chunk<T>(rows: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

async function seed() {
  const db = await getDb();
  if (!db) {
    throw new Error("DATABASE_URL no disponible: no se puede sembrar la base.");
  }

  const existing = await db.execute<{ total: number }>(
    sql`select count(*) as total from price_history`,
  );
  const rows = existing as unknown as Array<Array<{ total: number }> | { total: number }>;
  const first = Array.isArray(rows[0]) ? rows[0][0] : rows[0];
  const total = Number(first?.total ?? 0);

  const force = process.argv.includes("--force");

  if (total > 0 && !force) {
    console.log(`[seed] price_history ya tiene ${total} filas; se omite la carga.`);
    return;
  }

  // Con --force se reemplaza el snapshot generado; sin él, solo se limpia una carga a medias.
  if (force) {
    await db.delete(priceHistory);
  }
  await db.delete(ramOffers);
  await db.delete(salesEstimates);
  await db.delete(fxRates);

  await db.insert(stores).values(
    STORES.map(s => ({
      id: s.id,
      name: s.name,
      kind: s.kind,
      url: s.url,
      accent: s.accent,
      rating: String(s.rating),
      notes: s.notes,
    })),
  ).onDuplicateKeyUpdate({
    set: { name: sql`values(name)` },
  });

  for (const batch of chunk(OFFERS, 100)) {
    await db.insert(ramOffers).values(
      batch.map(o => ({ ...o, priceUsd: String(o.priceUsd) })),
    );
  }

  for (const batch of chunk(HISTORY, 250)) {
    await db.insert(priceHistory).values(
      batch.map(h => ({ ...h, priceUsd: String(h.priceUsd) })),
    );
  }

  await db.insert(fxRates).values(
    FX_SERIES.map(f => ({
      month: f.month,
      official: String(f.official),
      blue: String(f.blue),
      card: String(f.card),
      mep: String(f.mep),
    })),
  );

  for (const batch of chunk(SALES, 250)) {
    await db.insert(salesEstimates).values(batch);
  }

  console.log(
    `[seed] listo: ${STORES.length} tiendas, ${OFFERS.length} ofertas, ${HISTORY.length} puntos de serie, ${SALES.length} filas de ventas.`,
  );
}

seed()
  .then(() => process.exit(0))
  .catch(error => {
    console.error("[seed] error:", error);
    process.exit(1);
  });
