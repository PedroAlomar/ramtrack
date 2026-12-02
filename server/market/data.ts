import {
  DATA_CUTOFF,
  FAMILIES,
  INTERNATIONAL_STORES,
  LOCAL_STORES,
  MARKET_SHARE,
  type DataQuality,
  type FamilyRef,
  type MemoryType,
} from "../../shared/market";

/* ------------------------------------------------------------------ */
/* Utilidades deterministas                                           */
/* ------------------------------------------------------------------ */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function round(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/* ------------------------------------------------------------------ */
/* Calendario y tipo de cambio                                        */
/* ------------------------------------------------------------------ */

export const MONTHS: string[] = (() => {
  const result: string[] = [];
  for (let year = 2024; year <= 2026; year += 1) {
    for (let month = 1; month <= 12; month += 1) {
      result.push(`${year}-${String(month).padStart(2, "0")}`);
    }
  }
  return result;
})();

export const LAST_MONTH = MONTHS[MONTHS.length - 1];

function interpolate(anchors: Array<[string, number]>, month: string): number {
  const index = MONTHS.indexOf(month);
  let prev = anchors[0];
  for (let i = 0; i < anchors.length; i += 1) {
    const current = anchors[i];
    if (MONTHS.indexOf(current[0]) <= index) prev = current;
    else {
      const prevIndex = MONTHS.indexOf(prev[0]);
      const currentIndex = MONTHS.indexOf(current[0]);
      const ratio = (index - prevIndex) / Math.max(1, currentIndex - prevIndex);
      return prev[1] + (current[1] - prev[1]) * ratio;
    }
  }
  return prev[1];
}

const FX_ANCHORS = {
  official: [
    ["2024-01", 820],
    ["2024-06", 905],
    ["2024-12", 1030],
    ["2025-06", 1210],
    ["2025-12", 1465],
    ["2026-06", 1555],
    ["2026-12", 1640],
  ] as Array<[string, number]>,
  blue: [
    ["2024-01", 1055],
    ["2024-06", 1235],
    ["2024-12", 1205],
    ["2025-06", 1240],
    ["2025-12", 1500],
    ["2026-06", 1580],
    ["2026-12", 1670],
  ] as Array<[string, number]>,
  mep: [
    ["2024-01", 1080],
    ["2024-06", 1180],
    ["2024-12", 1085],
    ["2025-06", 1225],
    ["2025-12", 1490],
    ["2026-06", 1572],
    ["2026-12", 1656],
  ] as Array<[string, number]>,
};

export interface FxPoint {
  month: string;
  official: number;
  blue: number;
  card: number;
  mep: number;
}

export const FX_SERIES: FxPoint[] = MONTHS.map(month => {
  const official = interpolate(FX_ANCHORS.official, month);
  const blue = interpolate(FX_ANCHORS.blue, month);
  const mep = interpolate(FX_ANCHORS.mep, month);
  return {
    month,
    official: round(official),
    blue: round(blue),
    card: round(official * 1.3),
    mep: round(mep),
  };
});

export const LATEST_FX = FX_SERIES[FX_SERIES.length - 1];

/* ------------------------------------------------------------------ */
/* Precios internacionales (USD por módulo/kit)                       */
/* ------------------------------------------------------------------ */

const INTL_ANCHORS: Record<string, Array<[string, number]>> = {
  ddr4_8: [
    ["2024-01", 22],
    ["2024-06", 23],
    ["2024-12", 24],
    ["2025-06", 27],
    ["2025-09", 32],
    ["2025-12", 56],
    ["2026-02", 62],
    ["2026-06", 63],
    ["2026-12", 64],
  ],
  ddr4_16: [
    ["2024-01", 42],
    ["2024-06", 44],
    ["2024-12", 46],
    ["2025-06", 52],
    ["2025-09", 62],
    ["2025-12", 108],
    ["2026-02", 120],
    ["2026-06", 122],
    ["2026-12", 125],
  ],
  ddr5_16: [
    ["2024-01", 58],
    ["2024-06", 55],
    ["2024-12", 52],
    ["2025-06", 55],
    ["2025-09", 64],
    ["2025-12", 196],
    ["2026-02", 258],
    ["2026-06", 261],
    ["2026-12", 264],
  ],
  ddr5_32: [
    ["2024-01", 112],
    ["2024-06", 106],
    ["2024-12", 102],
    ["2025-06", 108],
    ["2025-09", 127],
    ["2025-12", 418],
    ["2026-02", 522],
    ["2026-06", 600],
    ["2026-12", 687],
  ],
};

/** Recargo local: impuestos, logística y margen minorista sobre el precio FOB. */
const LOCAL_MARKUP: Record<string, number> = {
  ddr4_8: 1.35,
  ddr4_16: 1.32,
  ddr5_16: 1.5,
  ddr5_32: 1.48,
};

export function intlUsd(family: string, month: string): number {
  const anchors = INTL_ANCHORS[family];
  const base = interpolate(anchors, month);
  const rand = mulberry32(hashKey(`${family}-${month}-intl`));
  return round(base * (1 + (rand() - 0.5) * 0.03), 2);
}

const STORE_FACTOR: Record<string, number> = {
  scp: 0.94,
  venex: 0.97,
  mexx: 0.985,
  compragamer: 1,
  fullh4rd: 1.015,
  maximus: 1.025,
  hardgames: 1.04,
  goldentech: 1.05,
  gamecenter: 1.06,
  clickgaming: 1.055,
  mercadolibre: 1.075,
  exxit: 1.11,
};

export interface HistoryPoint {
  storeId: string;
  family: string;
  month: string;
  priceArs: number;
  priceUsd: number;
}

export const HISTORY: HistoryPoint[] = (() => {
  const rows: HistoryPoint[] = [];
  for (const store of LOCAL_STORES) {
    for (const family of FAMILIES) {
      for (const month of MONTHS) {
        const rand = mulberry32(hashKey(`${store.id}-${family.key}-${month}`));
        const usd = intlUsd(family.key, month);
        const fx = FX_SERIES[MONTHS.indexOf(month)].official;
        const noise = 1 + (rand() - 0.5) * 0.06;
        const price = usd * fx * LOCAL_MARKUP[family.key] * STORE_FACTOR[store.id] * noise;
        rows.push({
          storeId: store.id,
          family: family.key,
          month,
          priceArs: Math.round(price / 100) * 100,
          priceUsd: round(price / fx, 2),
        });
      }
    }
  }
  for (const store of INTERNATIONAL_STORES) {
    for (const family of FAMILIES) {
      for (const month of MONTHS) {
        const usd = intlUsd(family.key, month);
        rows.push({
          storeId: store.id,
          family: family.key,
          month,
          priceArs: Math.round(usd * FX_SERIES[MONTHS.indexOf(month)].card),
          priceUsd: usd,
        });
      }
    }
  }
  return rows;
})();

export function priceFor(storeId: string, family: string, month: string): number {
  const row = HISTORY.find(h => h.storeId === storeId && h.family === family && h.month === month);
  return row ? row.priceArs : 0;
}

export function familyMedian(family: string, month: string): number {
  const values = LOCAL_STORES.map(store => priceFor(store.id, family, month)).filter(Boolean);
  return Math.round(median(values));
}

/* ------------------------------------------------------------------ */
/* Ofertas                                                            */
/* ------------------------------------------------------------------ */

interface ModelSeed {
  brand: string;
  name: string;
  family: string;
  speed: number;
  premium: number;
  stores: string[];
}

const BRAND_PREMIUM: Record<string, number> = {
  Kingston: 1.03,
  Corsair: 1.06,
  "G.Skill": 1.05,
  ADATA: 0.97,
  Team: 0.95,
  Patriot: 0.96,
  Lexar: 0.98,
  Crucial: 1.02,
  Mushkin: 0.96,
  Mancer: 0.87,
};

const MODELS: ModelSeed[] = [
  // DDR4 8 GB
  { brand: "Mancer", name: "Mancer Vant S 8GB DDR4 3200 CL19", family: "ddr4_8", speed: 3200, premium: 0.95, stores: ["compragamer", "maximus"] },
  { brand: "Team", name: "Team Vulcan 8GB DDR4 3200 CL16", family: "ddr4_8", speed: 3200, premium: 1, stores: ["compragamer", "fullh4rd", "mexx"] },
  { brand: "Corsair", name: "Corsair Vengeance RGB RS 8GB DDR4 3200", family: "ddr4_8", speed: 3200, premium: 1.12, stores: ["compragamer", "venex", "fullh4rd"] },
  { brand: "Corsair", name: "Corsair Vengeance RGB PRO 8GB DDR4 3200", family: "ddr4_8", speed: 3200, premium: 1.16, stores: ["compragamer", "mexx"] },
  { brand: "G.Skill", name: "G.Skill Ripjaws V 8GB DDR4 3200 CL16", family: "ddr4_8", speed: 3200, premium: 1.05, stores: ["hardgames", "goldentech"] },
  { brand: "Kingston", name: "Kingston Fury Beast 8GB DDR4 3200", family: "ddr4_8", speed: 3200, premium: 1.08, stores: ["venex", "hardgames", "scp", "clickgaming"] },
  { brand: "ADATA", name: "ADATA XPG Gammix D10 8GB DDR4 3200", family: "ddr4_8", speed: 3200, premium: 0.99, stores: ["fullh4rd", "mercadolibre", "gamecenter"] },
  { brand: "Patriot", name: "Patriot Viper Steel 8GB DDR4 3200", family: "ddr4_8", speed: 3200, premium: 1, stores: ["mercadolibre", "mexx"] },
  { brand: "Crucial", name: "Crucial 8GB DDR4 3200 CL22", family: "ddr4_8", speed: 3200, premium: 1.02, stores: ["hardgames", "exxit"] },
  { brand: "Lexar", name: "Lexar 8GB DDR4 3200", family: "ddr4_8", speed: 3200, premium: 0.97, stores: ["mercadolibre", "clickgaming"] },

  // DDR4 16 GB
  { brand: "Corsair", name: "Corsair Vengeance LPX 16GB (2×8) DDR4 3200 CL16", family: "ddr4_16", speed: 3200, premium: 1.04, stores: ["compragamer", "venex", "fullh4rd"] },
  { brand: "Kingston", name: "Kingston Fury Beast 16GB (2×8) DDR4 3600", family: "ddr4_16", speed: 3600, premium: 1.09, stores: ["compragamer", "scp", "hardgames"] },
  { brand: "G.Skill", name: "G.Skill Trident Z RGB 16GB (2×8) DDR4 3600", family: "ddr4_16", speed: 3600, premium: 1.14, stores: ["venex", "mexx", "goldentech"] },
  { brand: "Team", name: "Team T-Force Delta RGB 16GB (2×8) DDR4 3200", family: "ddr4_16", speed: 3200, premium: 1, stores: ["compragamer", "mercadolibre"] },
  { brand: "ADATA", name: "ADATA XPG Spectrix D50 16GB (2×8) DDR4 3200", family: "ddr4_16", speed: 3200, premium: 1.02, stores: ["fullh4rd", "gamecenter", "clickgaming"] },
  { brand: "Patriot", name: "Patriot Viper 16GB (2×8) DDR4 3600", family: "ddr4_16", speed: 3600, premium: 1.01, stores: ["mexx", "exxit"] },

  // DDR5 16 GB
  { brand: "Kingston", name: "Kingston Fury Beast 16GB DDR5 5200 CL40", family: "ddr5_16", speed: 5200, premium: 0.98, stores: ["compragamer"] },
  { brand: "Kingston", name: "Kingston Fury Beast 16GB DDR5 5600 CL40", family: "ddr5_16", speed: 5600, premium: 1, stores: ["compragamer", "venex", "amazon"] },
  { brand: "Kingston", name: "Kingston Fury Beast RGB 16GB DDR5 6000 CL36", family: "ddr5_16", speed: 6000, premium: 1.06, stores: ["hardgames", "scp"] },
  { brand: "Corsair", name: "Corsair Vengeance 16GB DDR5 6000 CL38", family: "ddr5_16", speed: 6000, premium: 1.05, stores: ["mexx", "compragamer", "fullh4rd"] },
  { brand: "G.Skill", name: "G.Skill Flare X5 16GB DDR5 6000 CL30", family: "ddr5_16", speed: 6000, premium: 1.08, stores: ["venex", "mexx", "newegg"] },
  { brand: "ADATA", name: "ADATA XPG Lancer 16GB DDR5 5600 CL36", family: "ddr5_16", speed: 5600, premium: 0.96, stores: ["gamecenter", "mercadolibre", "goldentech"] },
  { brand: "Team", name: "Team T-Force Vulcan 16GB DDR5 5600 CL38", family: "ddr5_16", speed: 5600, premium: 0.94, stores: ["compragamer", "clickgaming"] },
  { brand: "Lexar", name: "Lexar 16GB DDR5 5600 CL46", family: "ddr5_16", speed: 5600, premium: 0.95, stores: ["mercadolibre"] },
  { brand: "Mushkin", name: "Mushkin Redline 16GB DDR5 5600", family: "ddr5_16", speed: 5600, premium: 0.97, stores: ["mercadolibre"] },
  { brand: "Crucial", name: "Crucial Pro 16GB DDR5 5600 CL46", family: "ddr5_16", speed: 5600, premium: 1.01, stores: ["hardgames", "exxit"] },
  { brand: "Patriot", name: "Patriot Viper Venom 16GB DDR5 6000 CL36", family: "ddr5_16", speed: 6000, premium: 1.03, stores: ["maximus", "fullh4rd"] },

  // DDR5 32 GB
  { brand: "Corsair", name: "Corsair Vengeance 32GB (2×16) DDR5 6000 CL30", family: "ddr5_32", speed: 6000, premium: 1.04, stores: ["compragamer", "venex", "amazon"] },
  { brand: "G.Skill", name: "G.Skill Trident Z5 Neo RGB 32GB (2×16) DDR5 6000 CL30", family: "ddr5_32", speed: 6000, premium: 1.09, stores: ["newegg", "mexx", "hardgames"] },
  { brand: "Kingston", name: "Kingston Fury Renegade 32GB (2×16) DDR5 6000", family: "ddr5_32", speed: 6000, premium: 1.06, stores: ["compragamer", "scp"] },
  { brand: "ADATA", name: "ADATA XPG Lancer RGB 32GB (2×16) DDR5 6000", family: "ddr5_32", speed: 6000, premium: 0.98, stores: ["fullh4rd", "mercadolibre"] },
  { brand: "Team", name: "Team T-Force Delta RGB 32GB (2×16) DDR5 6000", family: "ddr5_32", speed: 6000, premium: 0.96, stores: ["venex", "clickgaming"] },
];

export interface OfferRow {
  id: string;
  storeId: string;
  productName: string;
  brand: string;
  memoryType: MemoryType;
  capacityGb: number;
  modules: number;
  speedMhz: number;
  priceArs: number;
  priceUsd: number;
  stock: number;
  quality: DataQuality;
  url: string;
  updatedAt: string;
}

function familyByKey(key: string): FamilyRef {
  return FAMILIES.find(f => f.key === key) ?? FAMILIES[0];
}

function storeUrl(storeId: string, name: string): string {
  const store = LOCAL_STORES.find(s => s.id === storeId);
  if (!store) return "https://www.amazon.com/s?k=ram";
  const slug = encodeURIComponent(name.split(" ").slice(0, 3).join(" "));
  if (store.kind === "marketplace") return `${store.url}?search=${slug}`;
  return `${store.url}/productos?criterio=${slug}`;
}

/** Ofertas reales relevadas (diciembre 2026). */
const REAL_OFFERS: Array<Omit<OfferRow, "id" | "memoryType" | "capacityGb" | "modules" | "priceUsd"> & { family: string }> = [
  {
    storeId: "scp",
    productName: "Lexar 16GB DDR5 5600 CL46",
    brand: "Lexar",
    family: "ddr5_16",
    speedMhz: 5600,
    priceArs: 497293,
    stock: 12,
    quality: "relevado",
    url: "https://pichinchadeldia.com.ar/precios/ddr5-16gb/",
    updatedAt: "2026-12-02",
  },
  {
    storeId: "goldentech",
    productName: "Lexar 16GB DDR5 5600 CL46",
    brand: "Lexar",
    family: "ddr5_16",
    speedMhz: 5600,
    priceArs: 566782,
    stock: 6,
    quality: "relevado",
    url: "https://pichinchadeldia.com.ar/precios/ddr5-16gb/",
    updatedAt: "2026-12-02",
  },
  {
    storeId: "clickgaming",
    productName: "Lexar 16GB DDR5 5600 CL46",
    brand: "Lexar",
    family: "ddr5_16",
    speedMhz: 5600,
    priceArs: 586000,
    stock: 4,
    quality: "relevado",
    url: "https://pichinchadeldia.com.ar/precios/ddr5-16gb/",
    updatedAt: "2026-12-02",
  },
  {
    storeId: "compragamer",
    productName: "Mancer Vant S 8GB DDR4 3200 CL19",
    brand: "Mancer",
    family: "ddr4_8",
    speedMhz: 3200,
    priceArs: 106837,
    stock: 38,
    quality: "relevado",
    url: "https://compragamer.com/productos?cate=15&filtros=184:DDR4",
    updatedAt: "2026-12-02",
  },
  {
    storeId: "compragamer",
    productName: "Corsair Vengeance RGB RS 8GB DDR4 3200",
    brand: "Corsair",
    family: "ddr4_8",
    speedMhz: 3200,
    priceArs: 156750,
    stock: 9,
    quality: "relevado",
    url: "https://compragamer.com/producto/Memoria_Corsair_DDR4_8GB_3200MHz_Vengeance_RGB_RS_14789",
    updatedAt: "2026-12-02",
  },
  {
    storeId: "compragamer",
    productName: "Corsair Vengeance RGB PRO 8GB DDR4 3200",
    brand: "Corsair",
    family: "ddr4_8",
    speedMhz: 3200,
    priceArs: 160050,
    stock: 3,
    quality: "relevado",
    url: "https://compragamer.com/producto/memoria_corsair_ddr4_8gb_3200mhz_vengeance_rgb_pro_13664",
    updatedAt: "2026-12-02",
  },
  {
    storeId: "venex",
    productName: "G.Skill Ripjaws V 8GB DDR4 3200 CL22",
    brand: "G.Skill",
    family: "ddr4_8",
    speedMhz: 3200,
    priceArs: 109500,
    stock: 15,
    quality: "relevado",
    url: "https://bestgaming.com.ar/producto/venex/memoria-ram-gskill-ddr4-8gb-3200mhz-cl22-bulk-sbe0pu",
    updatedAt: "2026-11-18",
  },
  {
    storeId: "exxit",
    productName: "Kingston Fury Beast 16GB DDR5 5200 CL40",
    brand: "Kingston",
    family: "ddr5_16",
    speedMhz: 5200,
    priceArs: 706677,
    stock: 7,
    quality: "relevado",
    url: "https://exxit.com.ar/cat/memoriadimddr5",
    updatedAt: "2026-12-01",
  },
  {
    storeId: "gamecenter",
    productName: "ADATA 16GB DDR5 4800 SODIMM CL40",
    brand: "ADATA",
    family: "ddr5_16",
    speedMhz: 4800,
    priceArs: 535400,
    stock: 5,
    quality: "relevado",
    url: "https://www.gamecentermdq.com.ar/catalogo?categoria=Memorias&sub=ddr5",
    updatedAt: "2026-12-01",
  },
  {
    storeId: "amazon",
    productName: "Kingston Fury Beast 16GB DDR5 5600",
    brand: "Kingston",
    family: "ddr5_16",
    speedMhz: 5600,
    priceArs: 249 * LATEST_FX.card,
    stock: 25,
    quality: "relevado",
    url: "https://www.amazon.com/s?k=ddr5+16gb",
    updatedAt: "2026-11-30",
  },
  {
    storeId: "newegg",
    productName: "G.Skill Flare X5 32GB (2×16) DDR5 6000 CL30",
    brand: "G.Skill",
    family: "ddr5_32",
    speedMhz: 6000,
    priceArs: 679.99 * LATEST_FX.card,
    stock: 18,
    quality: "relevado",
    url: "https://www.newegg.com",
    updatedAt: "2026-11-22",
  },
];

export const OFFERS: OfferRow[] = (() => {
  const rows: OfferRow[] = [];
  const realKeys = new Set(REAL_OFFERS.map(r => `${r.storeId}|${r.productName}`));

  for (const model of MODELS) {
    const family = familyByKey(model.family);
    for (const storeId of model.stores) {
      if (realKeys.has(`${storeId}|${model.name}`)) continue;
      const rand = mulberry32(hashKey(`${storeId}-${model.name}`));
      const base = familyMedian(model.family, LAST_MONTH);
      const storeFactor = STORE_FACTOR[storeId] ?? 1;
      const speedFactor = 1 + (model.speed - 5600) / 60000;
      const price =
        base *
        (BRAND_PREMIUM[model.brand] ?? 1) *
        model.premium *
        speedFactor *
        (storeFactor / 1.02) *
        (1 + (rand() - 0.5) * 0.05);
      const isIntl = storeId === "amazon" || storeId === "newegg";
      const fx = isIntl ? LATEST_FX.card : LATEST_FX.official;
      const priceArs = Math.round(price / 100) * 100;
      rows.push({
        id: `${storeId}-${family.key}-${hashKey(model.name).toString(36)}`,
        storeId,
        productName: model.name,
        brand: model.brand,
        memoryType: family.type,
        capacityGb: family.capacityGb,
        modules: family.modules,
        speedMhz: model.speed,
        priceArs,
        priceUsd: round(priceArs / fx, 2),
        stock: Math.round(rand() * 45),
        quality: "modelado",
        url: isIntl
          ? storeId === "amazon"
            ? "https://www.amazon.com/s?k=ram"
            : "https://www.newegg.com"
          : storeUrl(storeId, model.name),
        updatedAt: DATA_CUTOFF,
      });
    }
  }

  for (const real of REAL_OFFERS) {
    const family = familyByKey(real.family);
    const fx = real.storeId === "amazon" || real.storeId === "newegg" ? LATEST_FX.card : LATEST_FX.official;
    rows.push({
      ...real,
      id: `real-${real.storeId}-${hashKey(real.productName).toString(36)}`,
      memoryType: family.type,
      capacityGb: family.capacityGb,
      modules: family.modules,
      priceUsd: round(real.priceArs / fx, 2),
    });
  }

  return rows;
})();

/* ------------------------------------------------------------------ */
/* Ventas estimadas                                                   */
/* ------------------------------------------------------------------ */

const SEASONALITY: Record<number, number> = {
  1: 0.86,
  2: 0.9,
  3: 1.0,
  4: 0.96,
  5: 1.24,
  6: 1.02,
  7: 1.06,
  8: 0.94,
  9: 0.96,
  10: 1.04,
  11: 1.34,
  12: 1.18,
};

export interface SalesRow {
  storeId: string;
  month: string;
  units: number;
  revenueArs: number;
}

export const SALES: SalesRow[] = (() => {
  const rows: SalesRow[] = [];
  for (const month of MONTHS) {
    const [year, m] = month.split("-").map(Number);
    const monthNumber = m;
    const trend = 6400 + (MONTHS.indexOf(month) / MONTHS.length) * 2600;
    const seasonal = SEASONALITY[monthNumber] ?? 1;
    const rand = mulberry32(hashKey(`sales-${month}`));
    const total = trend * seasonal * (1 + (rand() - 0.5) * 0.06);
    const mix =
      familyMedian("ddr4_8", month) * 0.25 +
      familyMedian("ddr4_16", month) * 0.4 +
      familyMedian("ddr5_16", month) * 0.25 +
      familyMedian("ddr5_32", month) * 0.1;
    for (const store of LOCAL_STORES) {
      const share = (MARKET_SHARE[store.id] ?? 1) / 100;
      const units = Math.round(total * share);
      rows.push({
        storeId: store.id,
        month,
        units,
        revenueArs: Math.round(units * mix),
      });
    }
    void year;
  }
  return rows;
})();

/* ------------------------------------------------------------------ */
/* Resumen del último mes                                             */
/* ------------------------------------------------------------------ */

export interface FamilyStat {
  family: FamilyRef;
  medianArs: number;
  medianUsd: number;
  medianPerGbArs: number;
  minArs: number;
  maxArs: number;
  cheapestStoreId: string;
  offers: number;
}

export function familyStats(month: string): FamilyStat[] {
  return FAMILIES.map(family => {
    const rows = LOCAL_STORES.map(store => ({
      storeId: store.id,
      price: priceFor(store.id, family.key, month),
    })).filter(r => r.price > 0);
    const prices = rows.map(r => r.price);
    const cheapest = rows.reduce((a, b) => (b.price < a.price ? b : a), rows[0]);
    return {
      family,
      medianArs: Math.round(median(prices)),
      medianUsd: round(median(prices) / LATEST_FX.official, 0),
      medianPerGbArs: Math.round(median(prices) / family.capacityGb),
      minArs: Math.min(...prices),
      maxArs: Math.max(...prices),
      cheapestStoreId: cheapest.storeId,
      offers: OFFERS.filter(o => o.memoryType === family.type && o.capacityGb >= family.capacityGb).length,
    };
  });
}

export const CURRENT_FAMILY_STATS = familyStats(LAST_MONTH);
