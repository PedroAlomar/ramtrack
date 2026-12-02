import { getDb } from "../db";
import {
  fxRates,
  priceHistory,
  ramOffers,
  salesEstimates,
  stores as storesTable,
} from "../../drizzle/schema";
import {
  DATA_CUTOFF,
  FAMILIES,
  INTERNATIONAL_STORES,
  LOCAL_STORES,
  MARKET_SHARE,
  SOURCES,
  type StoreKind,
} from "../../shared/market";
import {
  FX_SERIES,
  HISTORY,
  LAST_MONTH,
  LATEST_FX,
  MONTHS,
  OFFERS,
  SALES,
  median,
  type OfferRow,
} from "./data";

export interface Dataset {
  stores: Array<{
    id: string;
    name: string;
    kind: StoreKind;
    url: string;
    accent: string;
    rating: number;
    notes: string;
  }>;
  offers: OfferRow[];
  history: Array<{ storeId: string; family: string; month: string; priceArs: number; priceUsd: number }>;
  fx: Array<{ month: string; official: number; blue: number; card: number; mep: number }>;
  sales: Array<{ storeId: string; month: string; units: number; revenueArs: number }>;
  source: "database" | "seed";
}

const FALLBACK_INTL = INTERNATIONAL_STORES.map(s => ({
  id: s.id,
  name: s.name,
  kind: s.kind,
  url: s.url,
  accent: s.accent,
  rating: s.rating,
  notes: s.notes,
}));

const FALLBACK: Dataset = {
  stores: [
    ...LOCAL_STORES.map(s => ({
      id: s.id,
      name: s.name,
      kind: s.kind,
      url: s.url,
      accent: s.accent,
      rating: s.rating,
      notes: s.notes,
    })),
    ...FALLBACK_INTL,
  ],
  offers: OFFERS,
  history: HISTORY,
  fx: FX_SERIES,
  sales: SALES,
  source: "seed",
};

let cache: { data: Dataset; at: number } | null = null;

async function readDatabase(): Promise<Dataset | null> {
  const db = await getDb();
  if (!db) return null;

  const [storeRows, offerRows, historyRows, fxRows, salesRows] = await Promise.all([
    db.select().from(storesTable),
    db.select().from(ramOffers),
    db.select().from(priceHistory),
    db.select().from(fxRates),
    db.select().from(salesEstimates),
  ]);

  if (storeRows.length === 0 || historyRows.length === 0) return null;

  return {
    stores: storeRows.map(s => ({
      id: s.id,
      name: s.name,
      kind: s.kind,
      url: s.url,
      accent: s.accent,
      rating: Number(s.rating),
      notes: s.notes ?? "",
    })),
    offers: offerRows.map(o => ({
      id: o.id,
      storeId: o.storeId,
      productName: o.productName,
      brand: o.brand,
      memoryType: o.memoryType,
      capacityGb: o.capacityGb,
      modules: o.modules,
      speedMhz: o.speedMhz,
      priceArs: o.priceArs,
      priceUsd: Number(o.priceUsd),
      stock: o.stock,
      quality: o.quality,
      url: o.url,
      updatedAt: String(o.updatedAt),
    })),
    history: historyRows.map(h => ({
      storeId: h.storeId,
      family: h.family,
      month: h.month,
      priceArs: h.priceArs,
      priceUsd: Number(h.priceUsd),
    })),
    fx: fxRows.map(f => ({
      month: f.month,
      official: Number(f.official),
      blue: Number(f.blue),
      card: Number(f.card),
      mep: Number(f.mep),
    })),
    sales: salesRows.map(s => ({
      storeId: s.storeId,
      month: s.month,
      units: s.units,
      revenueArs: Number(s.revenueArs),
    })),
    source: "database",
  };
}

export async function getDataset(): Promise<Dataset> {
  if (cache && Date.now() - cache.at < 60_000) return cache.data;
  try {
    const data = await readDatabase();
    if (data) {
      cache = { data, at: Date.now() };
      return data;
    }
  } catch (error) {
    console.warn("[market] database unavailable, using seed dataset:", error);
  }
  return FALLBACK;
}

/* ------------------------------------------------------------------ */
/* Cálculos                                                           */
/* ------------------------------------------------------------------ */

export function medianSeriesByFamily(
  data: Dataset,
  family: string,
  storeIds?: string[],
): Array<{ month: string; priceArs: number; priceUsd: number }> {
  return MONTHS.map(month => {
    const rows = data.history.filter(
      h =>
        h.family === family &&
        h.month === month &&
        (!storeIds || storeIds.includes(h.storeId)) &&
        data.stores.find(s => s.id === h.storeId)?.kind !== "international",
    );
    const price = median(rows.map(r => r.priceArs));
    const usd = median(rows.map(r => r.priceUsd));
    return { month, priceArs: Math.round(price), priceUsd: Math.round(usd * 100) / 100 };
  });
}

function statsFromData(data: Dataset, month: string) {
  return FAMILIES.map(family => {
    const rows = data.history
      .filter(
        h =>
          h.family === family.key &&
          h.month === month &&
          data.stores.find(s => s.id === h.storeId)?.kind !== "international",
      )
      .map(h => ({ storeId: h.storeId, price: h.priceArs }))
      .filter(r => r.price > 0);
    const prices = rows.map(r => r.price);
    if (prices.length === 0) {
      return {
        family,
        medianArs: 0,
        medianUsd: 0,
        medianPerGbArs: 0,
        minArs: 0,
        maxArs: 0,
        cheapestStoreId: "",
        offers: 0,
      };
    }
    const cheapest = rows.reduce((a, b) => (b.price < a.price ? b : a), rows[0]);
    return {
      family,
      medianArs: Math.round(median(prices)),
      medianUsd: Math.round(median(prices) / (data.fx.find(f => f.month === month)?.official ?? LATEST_FX.official)),
      medianPerGbArs: Math.round(median(prices) / family.capacityGb),
      minArs: Math.min(...prices),
      maxArs: Math.max(...prices),
      cheapestStoreId: cheapest.storeId,
      offers: data.offers.filter(o => o.memoryType === family.type && o.capacityGb >= family.capacityGb).length,
    };
  });
}

export function buildSummary(data: Dataset) {
  const fx = data.fx.find(f => f.month === LAST_MONTH) ?? LATEST_FX;
  const prevMonth = MONTHS[MONTHS.length - 2];
  const yearAgo = MONTHS[MONTHS.length - 13];

  const current = medianSeriesByFamily(data, "ddr5_16");
  const now = current[current.length - 1].priceArs;
  const prev = current[current.length - 2].priceArs;
  const yoy = current[current.length - 13].priceArs;
  const ddr4 = medianSeriesByFamily(data, "ddr4_8");

  const indexSeries = MONTHS.map(month => {
    const ddr5 = medianSeriesByFamily(data, "ddr5_16").find(p => p.month === month)!;
    const ddr4p = medianSeriesByFamily(data, "ddr4_8").find(p => p.month === month)!;
    const baseDdr5 = current[0].priceArs;
    const baseDdr4 = ddr4[0].priceArs;
    return {
      month,
      ddr5: Math.round((ddr5.priceArs / baseDdr5) * 100),
      ddr4: Math.round((ddr4p.priceArs / baseDdr4) * 100),
      usd: Math.round((ddr5.priceUsd / current[0].priceUsd) * 100),
    };
  });

  const familyStatsList = statsFromData(data, LAST_MONTH).map(stat => {
    const family = stat.family;
    const history = medianSeriesByFamily(data, family.key);
    const prevValue = history[history.length - 2].priceArs;
    const yearValue = history[history.length - 13].priceArs;
    return {
      key: family.key,
      label: family.label,
      shortLabel: family.shortLabel,
      type: family.type,
      capacityGb: family.capacityGb,
      medianArs: stat.medianArs,
      medianUsd: stat.medianUsd,
      perGbArs: stat.medianPerGbArs,
      minArs: stat.minArs,
      maxArs: stat.maxArs,
      cheapestStoreId: stat.cheapestStoreId,
      mom: Math.round(((stat.medianArs - prevValue) / prevValue) * 1000) / 10,
      yoy: Math.round(((stat.medianArs - yearValue) / yearValue) * 1000) / 10,
    };
  });

  const bestOffer = [...data.offers]
    .filter(o => data.stores.find(s => s.id === o.storeId)?.kind !== "international")
    .sort((a, b) => a.priceArs / a.capacityGb - b.priceArs / b.capacityGb)[0];

  const latestSales = data.sales.filter(s => s.month === LAST_MONTH);
  const totalUnits = latestSales.reduce((acc, s) => acc + s.units, 0);
  const totalRevenue = latestSales.reduce((acc, s) => acc + s.revenueArs, 0);

  const share = latestSales
    .map(s => {
      const store = data.stores.find(st => st.id === s.storeId);
      return {
        storeId: s.storeId,
        name: store?.name ?? s.storeId,
        accent: store?.accent ?? "#B6F04A",
        units: s.units,
        revenueArs: s.revenueArs,
        share: Math.round((s.units / Math.max(1, totalUnits)) * 1000) / 10,
        assumedShare: MARKET_SHARE[s.storeId] ?? 0,
      };
    })
    .sort((a, b) => b.units - a.units);

  const ddr5Now = familyStatsList.find(f => f.key === "ddr5_16")!;
  const ddr4Now = familyStatsList.find(f => f.key === "ddr4_8")!;
  const ratio = Math.round((ddr5Now.perGbArs / ddr4Now.perGbArs) * 100) / 100;
  const usdMultiple = Math.round((indexSeries[indexSeries.length - 1].usd / 100) * 10) / 10;
  const spread = ddr5Now.minArs ? Math.round((ddr5Now.maxArs / ddr5Now.minArs - 1) * 1000) / 10 : 0;

  const amazonDdr5 = data.history
    .filter(h => h.storeId === "amazon" && h.family === "ddr5_16")
    .sort((a, b) => a.month.localeCompare(b.month));
  const intlUsdDdr5 = amazonDdr5.length ? amazonDdr5[amazonDdr5.length - 1].priceUsd : 0;
  const intlGapDdr5 = intlUsdDdr5
    ? Math.round(((now / fx.official / intlUsdDdr5 - 1) * 100) * 10) / 10
    : 0;

  const storePrices = LOCAL_STORES.map(store => {
    const row = data.history.find(
      h => h.storeId === store.id && h.family === "ddr5_16" && h.month === LAST_MONTH,
    );
    const price = row?.priceArs ?? 0;
    return {
      storeId: store.id,
      name: store.name,
      accent: store.accent,
      priceArs: price,
      perGbArs: Math.round(price / 16),
    };
  }).sort((a, b) => a.priceArs - b.priceArs);

  return {
    cutoff: DATA_CUTOFF,
    lastMonth: LAST_MONTH,
    source: data.source,
    fx: {
      official: fx.official,
      blue: fx.blue,
      card: fx.card,
      mep: fx.mep,
    },
    kpis: {
      medianDdr5Ars: now,
      momDdr5: Math.round(((now - prev) / prev) * 1000) / 10,
      yoyDdr5: Math.round(((now - yoy) / yoy) * 1000) / 10,
      indexValue: indexSeries[indexSeries.length - 1].ddr5,
      indexUsd: indexSeries[indexSeries.length - 1].usd,
      pricePerGbDdr5: Math.round(now / 16),
      pricePerGbDdr4: ddr4Now.perGbArs,
      ddr5VsDdr4: ratio,
      stores: data.stores.filter(s => s.kind !== "international").length,
      offers: data.offers.length,
      totalUnits,
      totalRevenue,
      avgTicket: Math.round(totalRevenue / Math.max(1, totalUnits)),
      intlUsdDdr5,
      intlGapDdr5,
      bestOffer: bestOffer
        ? {
            id: bestOffer.id,
            name: bestOffer.productName,
            storeId: bestOffer.storeId,
            storeName: data.stores.find(s => s.id === bestOffer.storeId)?.name ?? "",
            priceArs: bestOffer.priceArs,
            perGb: Math.round(bestOffer.priceArs / bestOffer.capacityGb),
          }
        : null,
    },
    indexSeries,
    families: familyStatsList,
    share,
    storePrices,
    insights: [
      {
        tag: "crisis DRAM",
        title: `El precio en dólares se multiplicó por ${usdMultiple} desde 2024`,
        body: `El índice en USD de DDR5 16 GB pasó de 100 en enero 2024 a ${indexSeries[indexSeries.length - 1].usd} en diciembre 2026. En pesos el salto es mayor por el tipo de cambio.`,
      },
      {
        tag: "brecha",
        title: `DDR5 cuesta ${ratio}× DDR4 por GB`,
        body: `La mediana local marca ARS ${Math.round(ddr5Now.perGbArs).toLocaleString("es-AR")}/GB en DDR5 contra ARS ${Math.round(ddr4Now.perGbArs).toLocaleString("es-AR")}/GB en DDR4 8 GB.`,
      },
      {
        tag: "surtido",
        title: `La dispersión entre tiendas ronda el ${spread}%`,
        body: `Para DDR5 16 GB, la mediana es ARS ${ddr5Now.medianArs.toLocaleString("es-AR")} y el rango va de ARS ${ddr5Now.minArs.toLocaleString("es-AR")} a ARS ${ddr5Now.maxArs.toLocaleString("es-AR")}.`,
      },
      {
        tag: "ventas",
        title: "CyberMonday explica el pico anual de unidades",
        body: `Noviembre concentra el mayor volumen estimado del año; el ticket promedio de diciembre ronda ARS ${Math.round(totalRevenue / Math.max(1, totalUnits)).toLocaleString("es-AR")}.`,
      },
    ],
  };
}

export function buildOffers(
  data: Dataset,
  filters: {
    type?: string;
    capacity?: number;
    brand?: string;
    store?: string;
    sort?: string;
    query?: string;
  },
) {
  let rows = [...data.offers];
  if (filters.type && filters.type !== "all") rows = rows.filter(o => o.memoryType === filters.type);
  if (filters.capacity) rows = rows.filter(o => o.capacityGb === filters.capacity);
  if (filters.brand && filters.brand !== "all") rows = rows.filter(o => o.brand === filters.brand);
  if (filters.store === "local") {
    rows = rows.filter(o => data.stores.find(s => s.id === o.storeId)?.kind !== "international");
  } else if (filters.store && filters.store !== "all") {
    rows = rows.filter(o => o.storeId === filters.store);
  }
  if (filters.query) {
    const q = filters.query.toLowerCase();
    rows = rows.filter(o => o.productName.toLowerCase().includes(q));
  }

  const enriched = rows.map(o => {
    const store = data.stores.find(s => s.id === o.storeId);
    return {
      ...o,
      storeName: store?.name ?? o.storeId,
      storeKind: store?.kind ?? "local",
      accent: store?.accent ?? "#B6F04A",
      perGbArs: Math.round(o.priceArs / o.capacityGb),
      perGbUsd: Math.round((o.priceUsd / o.capacityGb) * 100) / 100,
    };
  });

  const sorters: Record<string, (a: (typeof enriched)[0], b: (typeof enriched)[0]) => number> = {
    priceAsc: (a, b) => a.priceArs - b.priceArs,
    priceDesc: (a, b) => b.priceArs - a.priceArs,
    perGbAsc: (a, b) => a.perGbArs - b.perGbArs,
    perGbDesc: (a, b) => b.perGbArs - a.perGbArs,
    stockDesc: (a, b) => b.stock - a.stock,
    nameAsc: (a, b) => a.productName.localeCompare(b.productName),
  };
  enriched.sort(sorters[filters.sort ?? "perGbAsc"] ?? sorters.perGbAsc);

  const prices = enriched.map(o => o.priceArs);
  const perGb = enriched.map(o => o.perGbArs);

  const byCapacity = Array.from(new Set(data.offers.map(o => o.capacityGb))).sort((a, b) => a - b);
  const brands = Array.from(new Set(data.offers.map(o => o.brand))).sort();

  return {
    offers: enriched,
    stats: {
      count: enriched.length,
      min: prices.length ? Math.min(...prices) : 0,
      median: prices.length ? Math.round(median(prices)) : 0,
      max: prices.length ? Math.max(...prices) : 0,
      medianPerGb: perGb.length ? Math.round(median(perGb)) : 0,
    },
    brands,
    capacities: byCapacity,
    stores: data.stores.map(s => ({ id: s.id, name: s.name, kind: s.kind })),
  };
}

export function buildHistory(data: Dataset) {
  const families = FAMILIES.map(family => {
    const series = medianSeriesByFamily(data, family.key);
    const first = series[0];
    const last = series[series.length - 1];
    const peak = series.reduce((a, b) => (b.priceArs > a.priceArs ? b : a), series[0]);
    return {
      key: family.key,
      label: family.label,
      shortLabel: family.shortLabel,
      type: family.type,
      capacityGb: family.capacityGb,
      series,
      totalChange: Math.round(((last.priceArs - first.priceArs) / first.priceArs) * 1000) / 10,
      usdChange: Math.round(((last.priceUsd - first.priceUsd) / first.priceUsd) * 1000) / 10,
      peakMonth: peak.month,
      peakArs: peak.priceArs,
    };
  });

  const storeSeries = LOCAL_STORES.map(store => ({
    storeId: store.id,
    name: store.name,
    accent: store.accent,
    series: FAMILIES.map(family => ({
      key: family.key,
      data: MONTHS.map(month => {
        const row = data.history.find(
          h => h.storeId === store.id && h.family === family.key && h.month === month,
        );
        return { month, priceArs: row?.priceArs ?? 0 };
      }),
    })),
  }));

  const monthly = MONTHS.map(month => {
    const rows = data.sales.filter(s => s.month === month);
    const units = rows.reduce((acc, s) => acc + s.units, 0);
    const revenue = rows.reduce((acc, s) => acc + s.revenueArs, 0);
    return {
      month,
      units,
      revenue,
      avgTicket: Math.round(revenue / Math.max(1, units)),
      ddr5: medianSeriesByFamily(data, "ddr5_16").find(p => p.month === month)?.priceArs ?? 0,
      ddr4: medianSeriesByFamily(data, "ddr4_8").find(p => p.month === month)?.priceArs ?? 0,
      fx: data.fx.find(f => f.month === month)?.official ?? 0,
    };
  });

  return { families, storeSeries, monthly, fx: data.fx };
}

export function buildInternational(data: Dataset) {
  const families = FAMILIES.map(family => {
    const localSeries = medianSeriesByFamily(data, family.key);
    const lastLocal = localSeries[localSeries.length - 1];
    const amazon = data.history
      .filter(h => h.storeId === "amazon" && h.family === family.key)
      .sort((a, b) => a.month.localeCompare(b.month));
    const newegg = data.history
      .filter(h => h.storeId === "newegg" && h.family === family.key)
      .sort((a, b) => a.month.localeCompare(b.month));
    const intl = amazon[amazon.length - 1] ?? newegg[newegg.length - 1];
    const intlUsd = intl?.priceUsd ?? 0;
    const gap = intlUsd ? ((lastLocal.priceUsd - intlUsd) / intlUsd) * 100 : 0;
    return {
      key: family.key,
      label: family.label,
      shortLabel: family.shortLabel,
      capacityGb: family.capacityGb,
      localArs: lastLocal.priceArs,
      localUsd: lastLocal.priceUsd,
      intlUsd,
      intlArs: Math.round(intlUsd * LATEST_FX.card),
      gap: Math.round(gap * 10) / 10,
      localPerGbUsd: Math.round((lastLocal.priceUsd / family.capacityGb) * 100) / 100,
      intlPerGbUsd: Math.round((intlUsd / family.capacityGb) * 100) / 100,
      localSeries,
      intlSeries: amazon.map(a => ({
        month: a.month,
        usd: a.priceUsd,
        newegg: newegg.find(n => n.month === a.month)?.priceUsd ?? null,
      })),
    };
  });

  return {
    families,
    fx: { official: LATEST_FX.official, blue: LATEST_FX.blue, card: LATEST_FX.card, mep: LATEST_FX.mep },
    notes: [
      "Precios internacionales sin impuestos, envío ni seguro; Amazon y Newegg como referencia de precio de lista.",
      "El costo de importación se estima con arancel 35%, IVA 21% y gastos de envío/gestión configurables.",
      "El tipo de cambio tarjeta (oficial + 30%) es el que suele aplicar a compras con tarjeta en el exterior.",
    ],
  };
}

export function buildSales(data: Dataset) {
  const monthly = MONTHS.map(month => {
    const rows = data.sales.filter(s => s.month === month);
    const units = rows.reduce((acc, s) => acc + s.units, 0);
    const revenue = rows.reduce((acc, s) => acc + s.revenueArs, 0);
    return { month, units, revenue, avgTicket: Math.round(revenue / Math.max(1, units)) };
  });

  const latest = data.sales.filter(s => s.month === LAST_MONTH);
  const total = latest.reduce((acc, s) => acc + s.units, 0);
  const byStore = latest
    .map(s => {
      const store = data.stores.find(st => st.id === s.storeId);
      return {
        storeId: s.storeId,
        name: store?.name ?? s.storeId,
        accent: store?.accent ?? "#B6F04A",
        units: s.units,
        revenueArs: s.revenueArs,
        share: Math.round((s.units / Math.max(1, total)) * 1000) / 10,
      };
    })
    .sort((a, b) => b.units - a.units);

  const topStores = byStore.slice(0, 6);
  const byStoreMonthly = monthly.map(m => {
    const row: Record<string, string | number> = { month: m.month };
    let others = 0;
    for (const store of data.stores.filter(s => s.kind !== "international")) {
      const units = data.sales.find(s => s.month === m.month && s.storeId === store.id)?.units ?? 0;
      if (topStores.some(t => t.storeId === store.id)) row[store.id] = units;
      else others += units;
    }
    row.otros = others;
    return row;
  });

  const years = Array.from(new Set(monthly.map(m => m.month.slice(0, 4))));
  const rawSeasonality = Array.from({ length: 12 }, (_, i) => {
    const monthNumber = i + 1;
    const ratios: number[] = [];
    for (const year of years) {
      const yearRows = monthly.filter(m => m.month.startsWith(year));
      const avg = yearRows.reduce((acc, v) => acc + v.units, 0) / Math.max(1, yearRows.length);
      const value = yearRows.find(m => Number(m.month.slice(5)) === monthNumber)?.units ?? 0;
      if (avg > 0) ratios.push(value / avg);
    }
    return {
      month: monthNumber,
      index: (ratios.reduce((acc, v) => acc + v, 0) / Math.max(1, ratios.length)) * 100,
    };
  });
  const meanIndex = rawSeasonality.reduce((acc, v) => acc + v.index, 0) / 12;
  const seasonality = rawSeasonality.map(item => ({
    month: item.month,
    index: Math.round((item.index / Math.max(1, meanIndex)) * 1000) / 10,
  }));

  const demandByCapacity = [
    { capacity: "8 GB", share: 24 },
    { capacity: "16 GB", share: 43 },
    { capacity: "32 GB", share: 26 },
    { capacity: "64 GB", share: 7 },
  ];

  return {
    monthly,
    byStore,
    byStoreMonthly,
    topStores: topStores.map(s => ({ storeId: s.storeId, name: s.name, accent: s.accent })),
    seasonality,
    demandByCapacity,
    totals: {
      units: monthly.reduce((acc, m) => acc + m.units, 0),
      revenue: monthly.reduce((acc, m) => acc + m.revenue, 0),
      avgTicket: Math.round(
        monthly.reduce((acc, m) => acc + m.revenue, 0) /
          Math.max(1, monthly.reduce((acc, m) => acc + m.units, 0)),
      ),
    },
  };
}

export function buildMethodology(data: Dataset) {
  return {
    sources: SOURCES,
    cutoff: DATA_CUTOFF,
    months: MONTHS.length,
    rows: {
      offers: data.offers.length,
      history: data.history.length,
      sales: data.sales.length,
    },
    source: data.source,
    families: FAMILIES,
    assumptions: [
      "Las series mensuales 2024-2026 son un modelo calibrado con anclas reales, no un scraping auditado.",
      "La participación de mercado y las unidades vendidas son estimaciones; no provienen de declaraciones de las tiendas.",
      "Los precios en pesos incluyen IVA y no incluyen envío.",
      "El tipo de cambio de referencia es el oficial vendedor; la calculadora permite elegir tarjeta, MEP o blue.",
    ],
  };
}

export async function latestUpdate(data: Dataset) {
  const dates = data.offers.map(o => o.updatedAt).sort();
  return dates[dates.length - 1] ?? DATA_CUTOFF;
}
