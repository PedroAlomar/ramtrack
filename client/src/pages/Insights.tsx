import { CalendarRange, Flame, Lightbulb, ShoppingCart, Store, TrendingUp } from "lucide-react";
import AppShell from "@/components/AppShell";
import { SalesChart, StoreSalesChart } from "@/components/charts";
import { ErrorState, LoadingRows, PageIntro, Panel, Tag } from "@/components/kit";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { formatArs } from "@shared/market";

const MONTH_NAMES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

export default function Insights() {
  const sales = trpc.market.sales.useQuery();
  const summary = trpc.market.summary.useQuery();

  const data = sales.data;
  const kpis = summary.data?.kpis;

  const maxShare = Math.max(...(data?.byStore.map(s => s.share) ?? [1]));
  const peakMonth = data?.seasonality.reduce((a, b) => (b.index > a.index ? b : a), data.seasonality[0]);
  const lowMonth = data?.seasonality.reduce((a, b) => (b.index < a.index ? b : a), data.seasonality[0]);
  const yearly = [2024, 2025, 2026].map(year => ({
    year,
    units: data?.monthly.filter(m => m.month.startsWith(String(year))).reduce((acc, m) => acc + m.units, 0) ?? 0,
  }));

  return (
    <AppShell>
      <PageIntro
        eyebrow="insights · demanda y estacionalidad"
        title="Qué se vende, cuándo y a qué precio."
        description="Las unidades y la facturación son estimaciones propias construidas con participación supuesta por tienda, estacionalidad del comercio electrónico argentino y ticket promedio del catálogo. Sirven para dimensionar el mercado, no para auditarlo."
        actions={<Tag tone="violet"><Lightbulb className="h-3 w-3" /> ventas estimadas</Tag>}
      />

      {sales.isLoading || summary.isLoading ? (
        <LoadingRows rows={9} />
      ) : sales.isError || !data ? (
        <ErrorState message="No se pudieron cargar los datos de ventas." onRetry={() => sales.refetch()} />
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "unidades 2024-2026", value: data.totals.units.toLocaleString("es-AR"), icon: ShoppingCart, tone: "text-ink" },
              { label: "facturación estimada", value: formatArs(data.totals.revenue), icon: TrendingUp, tone: "text-acid" },
              { label: "ticket promedio", value: formatArs(data.totals.avgTicket), icon: Store, tone: "text-cyan" },
              { label: "mes pico", value: MONTH_NAMES[(peakMonth?.month ?? 1) - 1], icon: Flame, tone: "text-amber" },
            ].map(item => (
              <div key={item.label} className="panel px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="label">{item.label}</span>
                  <item.icon className="h-3.5 w-3.5 text-dim" />
                </div>
                <div className={cn("num mt-1 truncate text-[17px]", item.tone)}>{item.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Panel
              index="01"
              title="unidades y ticket promedio · 2024-2026"
              className="xl:col-span-8"
              right={
                <div className="flex gap-3 text-[9px] uppercase tracking-[0.1em] text-mute">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 bg-acid/60" /> unidades</span>
                  <span className="flex items-center gap-1"><span className="h-0.5 w-3 bg-amber" /> ticket</span>
                </div>
              }
              bodyClassName="px-2 pb-2 pt-4 sm:px-3"
            >
              <SalesChart data={data.monthly} />
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-2 pt-2 text-[10px] text-dim">
                {yearly.map(item => (
                  <span key={item.year} className="flex items-baseline gap-1.5">
                    <span className="text-dim">{item.year}</span>
                    <span className="num text-ink">{(item.units / 1000).toFixed(1)}k u.</span>
                  </span>
                ))}
                <span className="ml-auto">
                  pico: {MONTH_NAMES[(peakMonth?.month ?? 1) - 1]} · valle: {MONTH_NAMES[(lowMonth?.month ?? 1) - 1]}
                </span>
              </div>
            </Panel>

            <Panel index="02" title="estacionalidad · índice base 100" className="xl:col-span-4">
              <div className="flex h-[150px] items-end gap-1">
                {data.seasonality.map(item => {
                  const max = Math.max(...data.seasonality.map(s => s.index));
                  const min = Math.min(...data.seasonality.map(s => s.index));
                  const height = 20 + ((item.index - min) / Math.max(1, max - min)) * 80;
                  const isPeak = item.month === peakMonth?.month;
                  return (
                    <div key={item.month} className="flex flex-1 flex-col items-center gap-1">
                      <span className={cn("num text-[8px]", isPeak ? "text-amber" : "text-dim")}>{item.index.toFixed(0)}</span>
                      <div
                        className={cn("w-full", isPeak ? "bg-amber/80" : "bg-acid/45")}
                        style={{ height: `${height}px` }}
                      />
                      <span className="text-[7px] text-dim">{MONTH_NAMES[item.month - 1]}</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 border-t border-line pt-2 text-[10px] leading-relaxed text-mute">
                Hot Sale (mayo) y CyberMonday (noviembre) concentran los picos; enero y febrero son los meses más flojos.
                El índice compara cada mes contra el promedio del período.
              </p>
            </Panel>
          </div>

          <Panel
            index="03"
            title="unidades por tienda · 2024-2026"
            right={
              <div className="hidden flex-wrap gap-2 text-[9px] text-mute sm:flex">
                {data.topStores.map(store => (
                  <span key={store.storeId} className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5" style={{ background: store.accent }} />
                    {store.name}
                  </span>
                ))}
              </div>
            }
            bodyClassName="px-2 pb-2 pt-4 sm:px-3"
          >
            <StoreSalesChart data={data.byStoreMonthly} series={data.topStores} />
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-2 pt-2 text-[10px] text-dim">
              <span>unidades estimadas por mes · áreas apiladas</span>
              <span className="ml-auto">las 6 tiendas de mayor volumen + resto</span>
            </div>
          </Panel>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Panel index="04" title="participación estimada por tienda" className="xl:col-span-5" bodyClassName="p-0">
              <div className="divide-y divide-line/70">
                {data.byStore.map((store, i) => (
                  <div key={store.storeId} className="flex items-center gap-2 px-3 py-[7px]">
                    <span className="num w-4 text-[9px] text-dim">{String(i + 1).padStart(2, "0")}</span>
                    <span className="w-24 truncate text-[11px] text-ink/90 sm:w-28">{store.name}</span>
                    <div className="h-2 flex-1 bg-panel-2">
                      <div
                        className="h-full"
                        style={{ width: `${(store.share / maxShare) * 100}%`, background: store.accent, opacity: 0.8 }}
                      />
                    </div>
                    <span className="num w-10 text-right text-[10px] text-mute">{store.share.toFixed(1)}%</span>
                    <span className="num hidden w-16 text-right text-[10px] text-dim sm:block">
                      {store.units.toLocaleString("es-AR")}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-line px-3 py-2 text-[9px] text-dim">
                Unidades de diciembre 2026 · total {kpis?.totalUnits.toLocaleString("es-AR")} u.
              </div>
            </Panel>

            <Panel index="05" title="demanda por capacidad" className="xl:col-span-3">
              <div className="space-y-3">
                {data.demandByCapacity.map(item => (
                  <div key={item.capacity}>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-mute">{item.capacity}</span>
                      <span className="num text-ink">{item.share}%</span>
                    </div>
                    <div className="mt-1 h-1.5 bg-panel-2">
                      <div className="h-full bg-acid/70" style={{ width: `${item.share}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 border-t border-line pt-2 text-[10px] leading-relaxed text-mute">
                16 GB sigue siendo el centro del mercado, pero 32 GB gana peso en DDR5 a medida que los kits de dos
                módulos se vuelven estándar.
              </p>
            </Panel>

            <Panel index="06" title="hallazgos del mercado" className="xl:col-span-4" bodyClassName="p-0">
              <div className="divide-y divide-line/70">
                {[
                  {
                    icon: Flame,
                    title: "Noviembre es el mes de mayor volumen",
                    body: `El índice de estacionalidad llega a ${peakMonth?.index.toFixed(0)} en CyberMonday, muy por encima del promedio anual.`,
                  },
                  {
                    icon: CalendarRange,
                    title: "El ticket sube con el precio, no con el volumen",
                    body: `El ticket promedio de diciembre ronda ${formatArs(kpis?.avgTicket ?? 0)}, traccionado por DDR5 32 GB.`,
                  },
                  {
                    icon: Store,
                    title: "Dos tiendas explican la mitad del mercado",
                    body: "Mercado Libre y Compra Gamer concentran cerca del 50% de las unidades estimadas; el resto se reparte entre retailers y casas de hardware.",
                  },
                  {
                    icon: Lightbulb,
                    title: "El stock es la variable oculta",
                    body: "Cuando la reposición se encarece, las tiendas priorizan modelos de mayor rotación y el surtido se achica.",
                  },
                ].map(item => (
                  <div key={item.title} className="flex gap-3 px-3 py-3">
                    <item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-acid" />
                    <div>
                      <div className="text-[11px] leading-snug text-ink">{item.title}</div>
                      <p className="mt-1 text-[10px] leading-relaxed text-mute">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          <div className="panel flex flex-col gap-2 border-amber/30 bg-amber/[0.03] p-3 text-[10px] leading-relaxed text-mute sm:flex-row sm:items-center">
            <span className="label text-amber">// nota metodológica</span>
            <p>
              Las ventas no son datos públicos: se estiman con participación de mercado supuesta y estacionalidad.
              Si conectás datos reales de órdenes o relevamientos, reemplazá la tabla <span className="text-ink">sales_estimates</span>{" "}
              y el resto del tablero se recalcula solo.
            </p>
          </div>
        </div>
      )}
    </AppShell>
  );
}
