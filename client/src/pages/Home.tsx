import { Link } from "wouter";
import { AlertTriangle, ArrowUpRight, Database, Info, Radar } from "lucide-react";
import AppShell from "@/components/AppShell";
import { IndexChart, PricePerGbChart, ShareDonut } from "@/components/charts";
import { Delta, ErrorState, LoadingRows, PageIntro, Panel, Stat, Tag } from "@/components/kit";
import { trpc } from "@/lib/trpc";
import { formatArs, formatUsd } from "@shared/market";

export default function Home() {
  const summary = trpc.market.summary.useQuery();
  const offers = trpc.market.offers.useQuery({ sort: "perGbAsc" });

  const data = summary.data;
  const bestLocal = offers.data?.offers.filter(o => o.storeKind !== "international").slice(0, 6) ?? [];
  const intlGap = data?.kpis.intlGapDdr5 ?? 0;

  return (
    <AppShell>
      <PageIntro
        eyebrow="dashboard · mercado argentino"
        title="El precio de la RAM, medido en pesos, en dólares y en paciencia."
        description="Observatorio de precios y ventas de memorias DDR4 y DDR5 en Argentina. Cruza 12 tiendas locales con Amazon y Newegg, y separa lo relevado de lo modelado para que sepas cuánto pesa cada dato."
        actions={
          <>
            <Tag tone="acid">
              <Database className="h-3 w-3" /> corte 02.12.26
            </Tag>
            <Link
              href="/comparador"
              className="inline-flex items-center gap-1 border border-acid bg-acid px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-background transition-opacity hover:opacity-90"
            >
              comparar precios <ArrowUpRight className="h-3 w-3" />
            </Link>
          </>
        }
      />

      {summary.isLoading ? (
        <LoadingRows rows={8} />
      ) : summary.isError || !data ? (
        <ErrorState message="No se pudo cargar el resumen del mercado." onRetry={() => summary.refetch()} />
      ) : (
        <div className="space-y-4">
          {/* Aviso de contexto */}
          <div className="fade-up flex flex-col gap-2 border border-amber/30 bg-amber/[0.04] px-3 py-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-amber">
              <AlertTriangle className="h-3.5 w-3.5" />
              contexto 2026
            </div>
            <p className="text-[11px] leading-relaxed text-mute">
              Crisis global de DRAM: el kit DDR5 2×16 GB en EE.UU. pasó de USD 127 (sep-2025) a USD 687
              (nov-2026). En Argentina la mediana de DDR5 16 GB ya supera los {formatArs(data.kpis.medianDdr5Ars)}.
            </p>
            <span className="ml-auto shrink-0 text-[10px] text-dim">fuente: PCPartPicker / PCSP</span>
          </div>

          {/* KPIs */}
          <div className="fade-up grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="panel">
              <Stat
                label="precio mediano · ddr5 16 gb"
                value={formatArs(data.kpis.medianDdr5Ars)}
                unit="ARS"
                delta={data.kpis.momDdr5}
                hint={`${formatArs(data.kpis.pricePerGbDdr5)}/GB · 12 tiendas`}
                quality={<Tag tone="acid">relevado + modelo</Tag>}
              />
            </div>
            <div className="panel">
              <Stat
                label="índice de precios · base ene-24"
                value={data.kpis.indexValue.toLocaleString("es-AR")}
                unit="pts"
                delta={data.kpis.indexValue - 100}
                hint={`En USD: +${data.kpis.indexUsd - 100}% · la brecha es el tipo de cambio`}
                quality={<Tag tone="amber">modelado</Tag>}
              />
            </div>
            <div className="panel">
              <Stat
                label="unidades estimadas · dic-26"
                value={data.kpis.totalUnits.toLocaleString("es-AR")}
                unit="u."
                hint={`Ticket promedio ${formatArs(data.kpis.avgTicket)} · 12 tiendas`}
                quality={<Tag tone="violet">estimado</Tag>}
              />
            </div>
            <div className="panel">
              <Stat
                label="brecha vs. amazon us"
                value={`${intlGap > 0 ? "+" : ""}${intlGap.toFixed(0)}%`}
                unit="más caro acá"
                hint={`Local ${formatUsd(data.kpis.medianDdr5Ars / data.fx.official)} vs. ${formatUsd(data.kpis.intlUsdDdr5)} allá`}
                quality={<Tag tone="cyan">USD/GB</Tag>}
              />
            </div>
          </div>

          {/* Gráfico principal + precio por GB */}
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Panel
              index="01"
              title="índice de precios · 2024 → 2026"
              className="fade-up xl:col-span-8"
              right={
                <div className="flex flex-wrap items-center gap-3 text-[9px] uppercase tracking-[0.1em]">
                  <span className="flex items-center gap-1 text-mute">
                    <span className="h-0.5 w-3 bg-acid" /> DDR5 16GB
                  </span>
                  <span className="flex items-center gap-1 text-mute">
                    <span className="h-0.5 w-3 bg-cyan" /> DDR4 8GB
                  </span>
                  <span className="flex items-center gap-1 text-mute">
                    <span className="h-0.5 w-3 border-t border-dashed border-amber" /> USD
                  </span>
                </div>
              }
              bodyClassName="px-2 pb-2 pt-4 sm:px-3"
            >
              <IndexChart data={data.indexSeries} />
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 border-t border-line px-2 pt-2 text-[10px] text-dim">
                <span>
                  base 100 = ene-2024 · nominal en pesos:{" "}
                  <span className="num text-acid">+{data.kpis.indexValue - 100}%</span>
                </span>
                <span>
                  en dólares: <span className="num text-amber">+{data.kpis.indexUsd - 100}%</span>
                </span>
                <span className="ml-auto">serie modelada y calibrada</span>
              </div>
            </Panel>

            <Panel
              index="02"
              title="precio por gb · dic-2026"
              className="fade-up xl:col-span-4"
              right={<span className="text-[10px] text-dim">mediana local</span>}
            >
              <PricePerGbChart data={data.families.map(f => ({ shortLabel: f.shortLabel, perGbArs: f.perGbArs, type: f.type }))} />
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-2">
                <div>
                  <div className="label">ddr5 vs ddr4</div>
                  <div className="num mt-0.5 text-[15px] text-acid">{data.kpis.ddr5VsDdr4}×</div>
                  <div className="text-[9px] text-dim">por GB</div>
                </div>
                <div>
                  <div className="label">mejor oferta</div>
                  <div className="num mt-0.5 text-[15px] text-ink">{formatArs(data.kpis.bestOffer?.perGb ?? 0)}</div>
                  <div className="truncate text-[9px] text-dim">{data.kpis.bestOffer?.storeName}</div>
                </div>
              </div>
            </Panel>
          </div>

          {/* Ranking + share + insights */}
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Panel
              index="03"
              title="ranking por tienda · precio ddr5 16 gb"
              className="fade-up xl:col-span-5"
              right={<Link href="/comparador" className="text-[10px] text-acid hover:underline">ver todo →</Link>}
              bodyClassName="p-0"
            >
              <div className="grid grid-cols-[auto_1fr_auto_auto] gap-2 border-b border-line px-4 py-2 text-[9px] uppercase tracking-[0.1em] text-dim">
                <span>#</span>
                <span>tienda</span>
                <span className="text-right">precio</span>
                <span className="w-14 text-right">ars/gb</span>
              </div>
              <div className="divide-y divide-line/70">
                {data.storePrices.map((store, i) => (
                  <div key={store.storeId} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-2 px-4 py-[7px] text-[11px] hover:bg-panel-2/60">
                    <span className="num text-[9px] text-dim">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-1.5 w-1.5 shrink-0" style={{ background: store.accent }} />
                      <span className="truncate text-ink/90">{store.name}</span>
                    </span>
                    <span className="num text-right text-ink">{formatArs(store.priceArs)}</span>
                    <span className="num w-14 text-right text-mute">{formatArs(store.perGbArs)}</span>
                  </div>
                ))}
              </div>
              <div className="px-4 py-2 text-[9px] text-dim">
                precio de referencia: mediana del modelo calibrado por tienda · no es cotización en vivo
              </div>
            </Panel>

            <Panel index="04" title="participación estimada de ventas" className="fade-up xl:col-span-3">
              <ShareDonut data={data.share.map(s => ({ name: s.name, share: s.share, accent: s.accent, units: s.units }))} />
              <div className="mt-2 border-t border-line pt-2 text-[9px] leading-relaxed text-dim">
                Mercado Libre y Compra Gamer concentran ~50% de las unidades estimadas. La participación es un
                supuesto del modelo, no un dato declarado.
              </div>
            </Panel>

            <Panel index="05" title="hallazgos rápidos" className="fade-up xl:col-span-4" bodyClassName="p-0">
              <div className="divide-y divide-line/70">
                {data.insights.map((insight, i) => (
                  <div key={insight.title} className="flex gap-3 px-4 py-3">
                    <span className="num pt-0.5 text-[9px] text-acid">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <div className="mb-1 flex items-center gap-2">
                        <Tag tone={i === 0 ? "alert" : i === 1 ? "acid" : i === 2 ? "amber" : "cyan"}>{insight.tag}</Tag>
                      </div>
                      <div className="text-[12px] leading-snug text-ink">{insight.title}</div>
                      <p className="mt-1 text-[10px] leading-relaxed text-mute">{insight.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          {/* Mejores ofertas + cómo leer */}
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Panel
              index="06"
              title="mejores precios por gb · ofertas destacadas"
              className="fade-up xl:col-span-7"
              right={<span className="text-[10px] text-dim">ARS/GB ascendente</span>}
              bodyClassName="p-0"
            >
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-line text-[9px] uppercase tracking-[0.1em] text-dim">
                      <th className="px-3 py-2 font-normal">producto</th>
                      <th className="px-3 py-2 font-normal">tienda</th>
                      <th className="px-3 py-2 text-right font-normal">precio</th>
                      <th className="px-3 py-2 text-right font-normal">ars/gb</th>
                      <th className="px-3 py-2 text-right font-normal">stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {bestLocal.map(offer => (
                      <tr key={offer.id} className="group hover:bg-panel-2/60">
                        <td className="max-w-[240px] px-3 py-2">
                          <div className="truncate text-ink/90">{offer.productName}</div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[9px] text-dim">
                            <span>{offer.memoryType}</span>
                            <span>·</span>
                            <span>{offer.speedMhz} MHz</span>
                            {offer.quality === "relevado" ? <Tag tone="acid" className="px-1 py-0 text-[8px]">real</Tag> : null}
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <span className="flex items-center gap-1.5 text-mute">
                            <span className="h-1.5 w-1.5" style={{ background: offer.accent }} />
                            {offer.storeName}
                          </span>
                        </td>
                        <td className="num px-3 py-2 text-right text-ink">{formatArs(offer.priceArs)}</td>
                        <td className="num px-3 py-2 text-right text-acid">{formatArs(offer.perGbArs)}</td>
                        <td className="num px-3 py-2 text-right text-mute">{offer.stock}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel index="07" title="cómo leer este tablero" className="fade-up xl:col-span-5">
              <div className="space-y-3 text-[11px] leading-relaxed text-mute">
                <div className="flex gap-2">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-acid" />
                  <p>
                    <span className="text-ink">Precio por GB</span> es la métrica comparable: un kit de 32 GB puede
                    costar el doble que uno de 16 GB y aun así convenir más por gigabyte.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Radar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan" />
                  <p>
                    Las etiquetas <span className="text-acid">REAL</span> marcan ofertas relevadas en diciembre 2026;
                    <span className="text-amber"> MODELADO</span> indica precios generados por el modelo calibrado.
                  </p>
                </div>
                <div className="border-t border-line pt-3">
                  <div className="label mb-2">qué cambió en 2026</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="border border-line p-2">
                      <div className="text-[9px] text-dim">DDR5 16 GB · EE.UU. · desde ene-2024</div>
                      <div className="num mt-1 text-[13px] text-ink">{formatUsd(data.kpis.intlUsdDdr5)}</div>
                      <Delta value={355.2} />
                    </div>
                    <div className="border border-line p-2">
                      <div className="text-[9px] text-dim">DDR4 8 GB · Argentina</div>
                      <div className="num mt-1 text-[13px] text-ink">{formatArs(data.families.find(f => f.key === "ddr4_8")?.medianArs ?? 0)}</div>
                      <Delta value={data.families.find(f => f.key === "ddr4_8")?.yoy ?? 0} />
                    </div>
                  </div>
                </div>
                <Link href="/metodologia" className="inline-flex items-center gap-1 border-b border-acid/40 pb-0.5 text-[10px] text-acid">
                  ver fuentes y limitaciones <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </Panel>
          </div>
        </div>
      )}
    </AppShell>
  );
}
