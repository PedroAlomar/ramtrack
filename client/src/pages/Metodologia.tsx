import { AlertTriangle, ArrowUpRight, BookOpen, Database, FileCheck2, FlaskConical, RefreshCw } from "lucide-react";
import AppShell from "@/components/AppShell";
import { ErrorState, LoadingRows, PageIntro, Panel, Tag } from "@/components/kit";
import { trpc } from "@/lib/trpc";

export default function Metodologia() {
  const methodology = trpc.market.methodology.useQuery();

  const data = methodology.data;

  return (
    <AppShell>
      <PageIntro
        eyebrow="metodología · transparencia de datos"
        title="Todo dato tiene dueño, fecha y un nivel de confianza."
        description="Este observatorio mezcla relevamientos reales con un modelo calibrado. Acá está qué se midió, cómo se estimó y qué no se puede afirmar con estos números."
        actions={<Tag tone="acid"><FileCheck2 className="h-3 w-3" /> corte 02.12.26</Tag>}
      />

      {methodology.isLoading ? (
        <LoadingRows rows={8} />
      ) : methodology.isError || !data ? (
        <ErrorState message="No se pudo cargar la metodología." onRetry={() => methodology.refetch()} />
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "puntos de serie", value: data.rows.history.toLocaleString("es-AR"), icon: Database },
              { label: "ofertas en catálogo", value: String(data.rows.offers), icon: FlaskConical },
              { label: "meses cubiertos", value: String(data.months), icon: BookOpen },
              { label: "fuente activa", value: data.source === "database" ? "MySQL" : "seed local", icon: RefreshCw },
            ].map(item => (
              <div key={item.label} className="panel px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="label">{item.label}</span>
                  <item.icon className="h-3.5 w-3.5 text-dim" />
                </div>
                <div className="num mt-1 text-[19px] text-ink">{item.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Panel
              index="01"
              title="fuentes y nivel de evidencia"
              className="xl:col-span-8"
              bodyClassName="p-0"
              right={
                <span className="text-[9px] uppercase tracking-[0.1em] text-dim">
                  actualizado {data.updatedAt.split("-").reverse().join(".")}
                </span>
              }
            >
              <div className="divide-y divide-line/70">
                {data.sources.map(source => (
                  <div key={source.label} className="flex flex-col gap-1.5 px-3 py-2.5 sm:flex-row sm:items-start sm:gap-3">
                    <div className="w-28 shrink-0">
                      <Tag tone={source.quality === "relevado" ? "acid" : "amber"} className="text-[8px]">
                        {source.quality === "relevado" ? "relevado" : "modelado"}
                      </Tag>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-ink">
                        {source.label}
                        {source.url.startsWith("http") ? (
                          <a href={source.url} target="_blank" rel="noreferrer" className="text-dim hover:text-acid">
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-mute">{source.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel index="02" title="cómo leer las etiquetas" className="xl:col-span-4">
              <div className="space-y-3 text-[11px] leading-relaxed text-mute">
                <div>
                  <Tag tone="acid">relevado</Tag>
                  <p className="mt-1 text-[10px]">
                    Precio publicado por la tienda o compilado por un comparador en una fecha concreta. Puede cambiar
                    en cualquier momento.
                  </p>
                </div>
                <div>
                  <Tag tone="amber">modelado</Tag>
                  <p className="mt-1 text-[10px]">
                    Precio generado por el modelo calibrado con las anclas reales, el costo internacional de la DRAM y
                    el tipo de cambio. No es una cotización.
                  </p>
                </div>
                <div>
                  <Tag tone="violet">estimado</Tag>
                  <p className="mt-1 text-[10px]">
                    Unidades, facturación y participación de mercado. Se derivan de supuestos, no de datos de ventas.
                  </p>
                </div>
                <div>
                  <Tag tone="cyan">usd/gb</Tag>
                  <p className="mt-1 text-[10px]">
                    Normalización para comparar mercados con monedas distintas; usa el dólar oficial del mes.
                  </p>
                </div>
              </div>
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Panel index="03" title="definiciones operativas" className="xl:col-span-7">
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                {[
                  {
                    term: "precio por GB",
                    def: "Precio del kit o módulo dividido por su capacidad total. Permite comparar 8, 16 y 32 GB en la misma escala.",
                  },
                  {
                    term: "mediana entre tiendas",
                    def: "Valor central de los precios de las 12 tiendas locales para una familia y un mes. Menos sensible a outliers que el promedio.",
                  },
                  {
                    term: "índice base 100",
                    def: "Precio de enero 2024 = 100. Muestra cuánto se multiplicó el precio nominal; la versión USD usa el oficial de cada mes.",
                  },
                  {
                    term: "brecha internacional",
                    def: "Diferencia porcentual entre el precio local en USD y el precio de lista de Amazon para la misma capacidad.",
                  },
                  {
                    term: "estacionalidad",
                    def: "Unidades de cada mes contra el promedio del período. Captura Hot Sale, CyberMonday y Navidad.",
                  },
                  {
                    term: "ticket promedio",
                    def: "Facturación estimada dividida por unidades estimadas. Sube cuando el mix se corre a DDR5 de mayor capacidad.",
                  },
                ].map(item => (
                  <div key={item.term} className="border-l border-line pl-3">
                    <div className="text-[11px] text-ink">{item.term}</div>
                    <p className="mt-1 text-[10px] leading-relaxed text-mute">{item.def}</p>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel index="04" title="limitaciones" className="xl:col-span-5">
              <div className="space-y-2.5">
                {data.assumptions.map((item, i) => (
                  <div key={i} className="flex gap-2 text-[10px] leading-relaxed text-mute">
                    <span className="num text-[9px] text-amber">{String(i + 1).padStart(2, "0")}</span>
                    <span>{item}</span>
                  </div>
                ))}
                <div className="mt-3 flex gap-2 border border-alert/30 bg-alert/[0.04] p-2 text-[10px] leading-relaxed text-alert">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    No usar estos valores para reclamar precios, presupuestar compras grandes ni comparar condiciones
                    comerciales: verificá siempre en la tienda.
                  </span>
                </div>
              </div>
            </Panel>
          </div>

          <Panel index="05" title="cómo se actualiza el dataset" bodyClassName="p-0">
            <div className="grid grid-cols-1 divide-y divide-line/70 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              {[
                {
                  step: "01",
                  title: "Relevamiento",
                  body: "Se cargan precios publicados por las tiendas y comparadores, con URL y fecha. Cada fila conserva la etiqueta relevado/modelado.",
                },
                {
                  step: "02",
                  title: "Persistencia",
                  body: "Las tablas stores, ram_offers, price_history, fx_rates y sales_estimates viven en MySQL. El seed es idempotente: no pisa datos existentes.",
                },
                {
                  step: "03",
                  title: "Recalculo",
                  body: "El backend calcula medianas, índices y brechas en cada consulta. Cambiar una fila actualiza todo el tablero sin tocar el frontend.",
                },
              ].map(item => (
                <div key={item.step} className="p-4">
                  <div className="num text-[10px] text-acid">{item.step}</div>
                  <div className="mt-1 text-[12px] text-ink">{item.title}</div>
                  <p className="mt-1 text-[10px] leading-relaxed text-mute">{item.body}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-line px-4 py-3">
              <div className="label mb-1">comandos del proyecto</div>
              <pre className="overflow-x-auto border border-line bg-panel-2 p-2 text-[10px] leading-relaxed text-mute">
{`pnpm db:push                         # crea/actualiza tablas
pnpm tsx server/market/seed.ts       # carga el dataset si está vacío
pnpm dev                             # servidor + preview`}
              </pre>
            </div>
          </Panel>
        </div>
      )}
    </AppShell>
  );
}
