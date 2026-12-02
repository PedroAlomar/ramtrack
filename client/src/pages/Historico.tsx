import { useMemo, useState } from "react";
import { LineChart as LineIcon } from "lucide-react";
import AppShell from "@/components/AppShell";
import { StoreSeriesChart, type StoreSeriesRow } from "@/components/charts";
import { ErrorState, LoadingRows, PageIntro, Panel, Tag } from "@/components/kit";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { formatArs, formatMonth, formatUsd } from "@shared/market";

const RANGES = [
  { key: "12", label: "12 m" },
  { key: "24", label: "24 m" },
  { key: "all", label: "36 m" },
];

function pearson(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  const meanA = a.reduce((x, y) => x + y, 0) / n;
  const meanB = b.reduce((x, y) => x + y, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i += 1) {
    num += (a[i] - meanA) * (b[i] - meanB);
    da += (a[i] - meanA) ** 2;
    db += (b[i] - meanB) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

export default function Historico() {
  const history = trpc.market.history.useQuery();
  const [family, setFamily] = useState("ddr5_16");
  const [range, setRange] = useState("all");
  const [unit, setUnit] = useState<"ars" | "usd">("ars");
  const [selected, setSelected] = useState<string[]>(["compragamer", "mercadolibre", "venex", "scp"]);

  const data = history.data;

  const activeFamily = data?.families.find(f => f.key === family);

  const chart = useMemo(() => {
    if (!data) return [];
    const limit = range === "12" ? 12 : range === "24" ? 24 : 36;
    const months = data.monthly.slice(-limit).map(m => m.month);
    return months.map(month => {
      const row: StoreSeriesRow = { month };
      for (const store of data.storeSeries) {
        const point = store.series.find(s => s.key === family)?.data.find(d => d.month === month);
        if (!point) continue;
        const fx = data.monthly.find(m => m.month === month)?.fx || 1;
        row[store.storeId] = unit === "ars" ? point.priceArs : Math.round(point.priceArs / fx);
      }
      return row;
    });
  }, [data, family, range, unit]);

  const lines = useMemo(() => {
    if (!data) return [];
    return data.storeSeries
      .filter(s => selected.includes(s.storeId))
      .map(s => ({ key: s.storeId, name: s.name, color: s.accent }));
  }, [data, selected]);

  const compare = useMemo(() => {
    if (!data) return [];
    const limit = range === "12" ? 12 : range === "24" ? 24 : 36;
    const ddr5 = data.families.find(f => f.key === "ddr5_16");
    const ddr4 = data.families.find(f => f.key === "ddr4_8");
    return data.monthly.slice(-limit).map(m => {
      const d5 = ddr5?.series.find(s => s.month === m.month);
      const d4 = ddr4?.series.find(s => s.month === m.month);
      return {
        month: m.month,
        ddr5: unit === "ars" ? d5?.priceArs ?? 0 : d5?.priceUsd ?? 0,
        ddr4: unit === "ars" ? d4?.priceArs ?? 0 : d4?.priceUsd ?? 0,
      };
    });
  }, [data, range, unit]);

  const correlation = useMemo(() => {
    if (!data) return 0;
    const prices = data.families.find(f => f.key === "ddr5_16")?.series.map(s => s.priceArs) ?? [];
    const fx = data.fx.map(f => f.official);
    return pearson(prices, fx);
  }, [data]);

  const monthlyRows = useMemo(() => {
    if (!data) return [];
    const limit = range === "12" ? 12 : range === "24" ? 24 : 36;
    const ddr5 = data.families.find(f => f.key === "ddr5_16");
    const ddr4 = data.families.find(f => f.key === "ddr4_8");
    return data.monthly
      .slice(-limit)
      .map(m => ({
        month: m.month,
        ddr5: ddr5?.series.find(s => s.month === m.month)?.priceArs ?? 0,
        ddr4: ddr4?.series.find(s => s.month === m.month)?.priceArs ?? 0,
        usd: ddr5?.series.find(s => s.month === m.month)?.priceUsd ?? 0,
        fx: m.fx,
        units: m.units,
      }))
      .reverse();
  }, [data, range]);

  return (
    <AppShell>
      <PageIntro
        eyebrow="series históricas · 2024-2026"
        title="Tres años de subas que no se parecen a nada anterior."
        description="La serie cruza el precio local en pesos, el precio en dólares y el tipo de cambio. Todo el tramo 2024-2026 es un modelo calibrado con relevamientos reales: sirve para leer tendencias y brechas, no para citar como precio auditado de cada tienda."
        actions={
          <Tag tone="amber">
            <LineIcon className="h-3 w-3" /> serie modelada
          </Tag>
        }
      />

      {history.isLoading ? (
        <LoadingRows rows={9} />
      ) : history.isError || !data ? (
        <ErrorState message="No se pudieron cargar las series." onRetry={() => history.refetch()} />
      ) : (
        <div className="space-y-3">
          {/* Controles */}
          <div className="panel flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="label">familia</span>
              <div className="flex flex-wrap border border-line p-0.5">
                {data.families.map(f => (
                  <button
                    key={f.key}
                    onClick={() => setFamily(f.key)}
                    className={cn(
                      "px-2 py-1 text-[10px] uppercase tracking-[0.08em]",
                      family === f.key ? "bg-acid text-background" : "text-mute hover:text-ink",
                    )}
                  >
                    {f.shortLabel}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="label">rango</span>
              <div className="flex border border-line p-0.5">
                {RANGES.map(r => (
                  <button
                    key={r.key}
                    onClick={() => setRange(r.key)}
                    className={cn(
                      "px-2 py-1 text-[10px]",
                      range === r.key ? "bg-acid text-background" : "text-mute hover:text-ink",
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <span className="label ml-2">moneda</span>
              <div className="flex border border-line p-0.5">
                {[
                  { k: "ars" as const, l: "ARS" },
                  { k: "usd" as const, l: "USD" },
                ].map(u => (
                  <button
                    key={u.k}
                    onClick={() => setUnit(u.k)}
                    className={cn(
                      "px-2 py-1 text-[10px]",
                      unit === u.k ? "bg-acid text-background" : "text-mute hover:text-ink",
                    )}
                  >
                    {u.l}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1 lg:ml-auto">
              {data.storeSeries.map(store => (
                <button
                  key={store.storeId}
                  onClick={() =>
                    setSelected(prev =>
                      prev.includes(store.storeId)
                        ? prev.filter(id => id !== store.storeId)
                        : prev.length >= 7
                          ? prev
                          : [...prev, store.storeId],
                    )
                  }
                  title={!selected.includes(store.storeId) && selected.length >= 7 ? "Máximo 7 tiendas: quitá una para agregar otra" : undefined}
                  className={cn(
                    "flex items-center gap-1 border px-1.5 py-1 text-[9px] transition-colors",
                    selected.includes(store.storeId)
                      ? "border-line-strong text-ink"
                      : "border-transparent text-dim hover:text-mute",
                    !selected.includes(store.storeId) && selected.length >= 7 && "cursor-not-allowed opacity-40",
                  )}
                >
                  <span className="h-1.5 w-1.5" style={{ background: store.accent, opacity: selected.includes(store.storeId) ? 1 : 0.3 }} />
                  {store.name}
                </button>
              ))}
            </div>
          </div>

          {/* Stats de la familia */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                label: "variación nominal 2024-2026",
                value: `+${activeFamily?.totalChange ?? 0}%`,
                tone: "text-acid",
              },
              {
                label: "variación en dólares",
                value: `${(activeFamily?.usdChange ?? 0) > 0 ? "+" : ""}${activeFamily?.usdChange ?? 0}%`,
                tone: "text-amber",
              },
              {
                label: "pico de la serie",
                value: formatArs(activeFamily?.peakArs ?? 0),
                sub: activeFamily ? formatMonth(activeFamily.peakMonth) : "",
                tone: "text-ink",
              },
              {
                label: "correlación con el dólar oficial",
                value: correlation.toFixed(2),
                sub: "r de Pearson · mensual",
                tone: "text-cyan",
              },
            ].map(item => (
              <div key={item.label} className="panel px-3 py-2.5">
                <div className="label">{item.label}</div>
                <div className={cn("num mt-1 text-[19px]", item.tone)}>{item.value}</div>
                {item.sub ? <div className="mt-0.5 text-[9px] text-dim">{item.sub}</div> : null}
              </div>
            ))}
          </div>

          {/* Gráfico por tienda */}
          <Panel
            index="01"
            title={`precio por tienda · ${activeFamily?.shortLabel ?? ""} · ${unit.toUpperCase()}`}
            right={<span className="text-[9px] uppercase tracking-[0.1em] text-dim">mediana mensual modelada</span>}
            bodyClassName="px-2 pb-2 pt-4 sm:px-3"
          >
            <StoreSeriesChart
              data={chart}
              lines={lines}
              height={330}
              unit={unit}
            />
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-2 pt-2 text-[10px] text-dim">
              <span>seleccioná hasta 7 tiendas arriba</span>
              <span className="ml-auto">
                {unit === "ars" ? "pesos corrientes, sin deflactar" : "dólares al oficial de cada mes"}
              </span>
            </div>
          </Panel>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            {/* DDR4 vs DDR5 */}
            <Panel index="02" title="ddr5 16 gb vs. ddr4 8 gb" className="xl:col-span-7" bodyClassName="px-2 pb-2 pt-4 sm:px-3">
              <StoreSeriesChart
                data={compare}
                lines={[
                  { key: "ddr5", name: "DDR5 16GB", color: "var(--acid)" },
                  { key: "ddr4", name: "DDR4 8GB", color: "var(--cyan)" },
                ]}
                height={240}
                unit={unit}
              />
              <div className="mt-2 border-t border-line px-2 pt-2 text-[10px] leading-relaxed text-dim">
                DDR4 hizo casi toda su suba entre julio 2025 y febrero 2026; DDR5 siguió escalando durante todo 2026.
                En Argentina ambos movimientos se amplifican por el tipo de cambio.
              </div>
            </Panel>

            {/* Lectura */}
            <Panel index="03" title="qué dice la serie" className="xl:col-span-5">
              <div className="space-y-3 text-[11px] leading-relaxed text-mute">
                <p>
                  El precio nominal de {activeFamily?.shortLabel} subió{" "}
                  <span className="text-acid">+{activeFamily?.totalChange}%</span> desde enero 2024, pero en dólares
                  el salto fue <span className="text-amber">{activeFamily?.usdChange}%</span>. La diferencia no es
                  margen: es tipo de cambio.
                </p>
                <p>
                  La correlación mensual entre el precio local y el dólar oficial es{" "}
                  <span className="text-cyan">{correlation.toFixed(2)}</span>. Cuanto más cerca de 1, más explica el
                  FX el movimiento de precios; el resto viene del costo internacional de la DRAM.
                </p>
                <div className="border border-line p-2.5">
                  <div className="label mb-1.5">hitos del período</div>
                  <div className="space-y-1.5 text-[10px]">
                    <div className="flex justify-between gap-2">
                      <span className="text-mute">jul-2025</span>
                      <span className="text-right text-ink/80">arranca la suba de DDR4</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-mute">oct-2025</span>
                      <span className="text-right text-ink/80">DDR5 se despega del DDR4</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-mute">feb-2026</span>
                      <span className="text-right text-ink/80">DDR4 se estabiliza; DDR5 sigue</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-mute">nov-2026</span>
                      <span className="text-right text-ink/80">pico de la serie en pesos</span>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-dim">
                  Cuidado con comparar un pico puntual contra un valle puntual: acá se usan promedios mensuales de
                  mediana entre tiendas.
                </p>
              </div>
            </Panel>
          </div>

          {/* Tabla mensual */}
          <Panel
            index="04"
            title="detalle mensual"
            bodyClassName="p-0"
            right={<span className="text-[9px] uppercase tracking-[0.1em] text-dim">{monthlyRows.length} meses</span>}
          >
            <div className="max-h-[340px] overflow-auto">
              <table className="w-full min-w-[620px] text-left text-[11px]">
                <thead className="sticky top-0 bg-panel">
                  <tr className="border-b border-line text-[9px] uppercase tracking-[0.1em] text-dim">
                    <th className="px-3 py-2 font-normal">mes</th>
                    <th className="px-3 py-2 text-right font-normal">ddr5 16 gb</th>
                    <th className="px-3 py-2 text-right font-normal">ddr5 usd</th>
                    <th className="px-3 py-2 text-right font-normal">ddr4 8 gb</th>
                    <th className="px-3 py-2 text-right font-normal">dólar oficial</th>
                    <th className="px-3 py-2 text-right font-normal">unidades est.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {monthlyRows.map(row => (
                    <tr key={row.month} className="hover:bg-panel-2/60">
                      <td className="px-3 py-1.5 text-mute">{formatMonth(row.month)}</td>
                      <td className="num px-3 py-1.5 text-right text-ink">{formatArs(row.ddr5)}</td>
                      <td className="num px-3 py-1.5 text-right text-mute">{formatUsd(row.usd)}</td>
                      <td className="num px-3 py-1.5 text-right text-ink/80">{formatArs(row.ddr4)}</td>
                      <td className="num px-3 py-1.5 text-right text-mute">{formatArs(row.fx)}</td>
                      <td className="num px-3 py-1.5 text-right text-cyan">{row.units.toLocaleString("es-AR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}
    </AppShell>
  );
}
