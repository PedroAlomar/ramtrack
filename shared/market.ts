/** Tipos y constantes compartidas entre el dataset del servidor y la interfaz. */

export type StoreKind = "local" | "marketplace" | "international";
export type MemoryType = "DDR4" | "DDR5";
export type DataQuality = "relevado" | "modelado";

export interface StoreRef {
  id: string;
  name: string;
  kind: StoreKind;
  url: string;
  accent: string;
  rating: number;
  notes: string;
}

export interface FamilyRef {
  key: string;
  label: string;
  shortLabel: string;
  type: MemoryType;
  capacityGb: number;
  modules: number;
}

export const STORES: StoreRef[] = [
  {
    id: "compragamer",
    name: "Compra Gamer",
    kind: "local",
    url: "https://compragamer.com",
    accent: "#B6F04A",
    rating: 4.7,
    notes: "Referencia del mercado gamer local; fuerte volumen en kits DDR4 y DDR5.",
  },
  {
    id: "mercadolibre",
    name: "Mercado Libre",
    kind: "marketplace",
    url: "https://listado.mercadolibre.com.ar/memoria-ram",
    accent: "#F0B84A",
    rating: 4.6,
    notes: "Marketplace con mayor dispersión de precios y vendedores.",
  },
  {
    id: "venex",
    name: "Venex",
    kind: "local",
    url: "https://www.venex.com.ar",
    accent: "#58C8E8",
    rating: 4.5,
    notes: "Retail de hardware con catálogo amplio y precios competitivos.",
  },
  {
    id: "hardgames",
    name: "HardGames",
    kind: "local",
    url: "https://www.hardgames.com.ar",
    accent: "#FF6B5A",
    rating: 4.4,
    notes: "Tienda especializada en hardware y periféricos.",
  },
  {
    id: "fullh4rd",
    name: "FullH4rd",
    kind: "local",
    url: "https://www.fullh4rd.com.ar",
    accent: "#C9A7FF",
    rating: 4.5,
    notes: "Cadenas de hardware con presencia en CABA y GBA.",
  },
  {
    id: "mexx",
    name: "Mexx",
    kind: "local",
    url: "https://www.mexx.com.ar",
    accent: "#7ED6A5",
    rating: 4.3,
    notes: "Retail histórico de informática, buena cobertura de marcas.",
  },
  {
    id: "scp",
    name: "SCP Hardstore",
    kind: "local",
    url: "https://www.scphardstore.com.ar",
    accent: "#E8E36B",
    rating: 4.4,
    notes: "Comercio con precios agresivos en DDR5 según el relevamiento de octubre 2026.",
  },
  {
    id: "goldentech",
    name: "GoldenTech",
    kind: "local",
    url: "https://www.goldentech.com.ar",
    accent: "#F4A261",
    rating: 4.2,
    notes: "Comercio de hardware y armado de PCs.",
  },
  {
    id: "clickgaming",
    name: "Click Gaming",
    kind: "local",
    url: "https://www.clickgaming.com.ar",
    accent: "#8AB6F0",
    rating: 4.3,
    notes: "Tienda gamer con stock rotativo.",
  },
  {
    id: "exxit",
    name: "Exxit",
    kind: "local",
    url: "https://exxit.com.ar",
    accent: "#FF9FB2",
    rating: 4.1,
    notes: "Retail con cuotas y precios de lista más altos.",
  },
  {
    id: "gamecenter",
    name: "Game Center MDQ",
    kind: "local",
    url: "https://www.gamecentermdq.com.ar",
    accent: "#9BE7D0",
    rating: 4.2,
    notes: "Comercio regional de Mar del Plata.",
  },
  {
    id: "maximus",
    name: "Maximus",
    kind: "local",
    url: "https://www.maximus.com.ar",
    accent: "#D4B483",
    rating: 4.0,
    notes: "Comercio de hardware con catálogo acotado.",
  },
  {
    id: "amazon",
    name: "Amazon US",
    kind: "international",
    url: "https://www.amazon.com/s?k=ddr5+ram",
    accent: "#FF9900",
    rating: 4.6,
    notes: "Referencia internacional; precio sin impuestos ni envío a Argentina.",
  },
  {
    id: "newegg",
    name: "Newegg",
    kind: "international",
    url: "https://www.newegg.com",
    accent: "#E85D75",
    rating: 4.4,
    notes: "Referencia internacional de kits DDR5; precios first-party.",
  },
];

export const FAMILIES: FamilyRef[] = [
  {
    key: "ddr4_8",
    label: "DDR4 · 8 GB (1×8)",
    shortLabel: "DDR4 8GB",
    type: "DDR4",
    capacityGb: 8,
    modules: 1,
  },
  {
    key: "ddr4_16",
    label: "DDR4 · 16 GB (2×8)",
    shortLabel: "DDR4 16GB",
    type: "DDR4",
    capacityGb: 16,
    modules: 2,
  },
  {
    key: "ddr5_16",
    label: "DDR5 · 16 GB (1×16)",
    shortLabel: "DDR5 16GB",
    type: "DDR5",
    capacityGb: 16,
    modules: 1,
  },
  {
    key: "ddr5_32",
    label: "DDR5 · 32 GB (2×16)",
    shortLabel: "DDR5 32GB",
    type: "DDR5",
    capacityGb: 32,
    modules: 2,
  },
];

export const LOCAL_STORES = STORES.filter(s => s.kind !== "international");
export const INTERNATIONAL_STORES = STORES.filter(s => s.kind === "international");

/** Participación estimada de mercado por tienda local (suma 100). */
export const MARKET_SHARE: Record<string, number> = {
  mercadolibre: 26,
  compragamer: 24,
  venex: 15,
  fullh4rd: 8,
  hardgames: 7,
  mexx: 6,
  scp: 4,
  maximus: 3,
  goldentech: 2,
  clickgaming: 2,
  exxit: 2,
  gamecenter: 1,
};

export interface SourceRef {
  label: string;
  detail: string;
  url: string;
  quality: DataQuality;
}

export const SOURCES: SourceRef[] = [
  {
    label: "La Pichincha · DDR5 16 GB",
    detail: "153 productos en 10 comercios: mediana ARS 646.102, rango 344.469–1.930.912 (17/10/2026).",
    url: "https://pichinchadeldia.com.ar/precios/ddr5-16gb/",
    quality: "relevado",
  },
  {
    label: "Compra Gamer · DDR4 8 GB",
    detail: "Listado público: Mancer ARS 106.837; Corsair Vengeance ARS 156.750–160.050.",
    url: "https://compragamer.com/productos?cate=15&filtros=184:DDR4",
    quality: "relevado",
  },
  {
    label: "Venex · G.Skill DDR4 8 GB",
    detail: "Precio registrado ARS 109.500 el 18/11/2026.",
    url: "https://bestgaming.com.ar/producto/venex/memoria-ram-gskill-ddr4-8gb-3200mhz-cl22-bulk-sbe0pu",
    quality: "relevado",
  },
  {
    label: "PCSP · RAM Price Chart 2026",
    detail: "PCPartPicker US: 2×16 GB DDR4-3200 ~USD 292 y DDR5-6000 ~USD 687 (22/11/2026).",
    url: "https://pcserverandparts.com/news/ram-price-chart-2026/",
    quality: "relevado",
  },
  {
    label: "Tom's Hardware · price tracking",
    detail: "Mínimos DDR5 16 GB: USD 199–264 según velocidad y stock (2026).",
    url: "https://www.tomshardware.com/gift-guides-seasonal-sales/the-lowest-priced-ram-in-2026-price-tracking-on-ddr5-and-ddr4-memory-of-all-capacities",
    quality: "relevado",
  },
  {
    label: "Dólar hoy · 02/12/2026",
    detail: "Oficial 1.640 · blue 1.670 · tarjeta 2.132 · MEP 1.656.",
    url: "https://www.lanacion.com.ar/dolar-hoy/",
    quality: "relevado",
  },
  {
    label: "Series 2024–2026",
    detail: "Modelo determinista calibrado con las anclas anteriores; no son precios auditados por tienda.",
    url: "/metodologia",
    quality: "modelado",
  },
  {
    label: "Ventas por tienda",
    detail: "Estimación propia a partir de participación supuesta, estacionalidad y ticket promedio.",
    url: "/metodologia",
    quality: "modelado",
  },
];

export const DATA_CUTOFF = "2026-12-02";

export const USD_FMT = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const ARS_FMT = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

export function formatArs(value: number): string {
  return ARS_FMT.format(value);
}

export function formatUsd(value: number): string {
  return USD_FMT.format(value);
}

export function formatMonth(month: string): string {
  const [year, m] = month.split("-");
  const names = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  return `${names[Number(m) - 1]} ${year.slice(2)}`;
}
