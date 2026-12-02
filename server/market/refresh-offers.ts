/**
 * Refresca el catálogo de ofertas (snapshot) sin tocar series, FX ni ventas.
 * Uso: pnpm tsx server/market/refresh-offers.ts
 */
import { sql } from "drizzle-orm";
import { getDb } from "../db";
import { ramOffers, stores } from "../../drizzle/schema";
import { STORES } from "../../shared/market";
import { OFFERS } from "./data";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_URL no disponible");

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

  await db.delete(ramOffers);

  for (let i = 0; i < OFFERS.length; i += 100) {
    const batch = OFFERS.slice(i, i + 100);
    await db.insert(ramOffers).values(batch.map(o => ({ ...o, priceUsd: String(o.priceUsd) })));
  }

  console.log(`[refresh-offers] ${OFFERS.length} ofertas cargadas.`);
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error("[refresh-offers] error:", error);
    process.exit(1);
  });
