import { useMemo, useState } from "react";
import { ArrowUpRight, Filter, Search, SlidersHorizontal } from "lucide-react";
import AppShell from "@/components/AppShell";
import { ScatterBars } from "@/components/charts";
import { EmptyState, ErrorState, LoadingRows, PageIntro, Panel, Tag } from "@/components/kit";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { formatArs, formatUsd } from "@shared/market";

const CAPACITIES = [8, 16, 32];

export default function Comparador() {
  const [type, setType] = useState("all");
  const [capacity, setCapacity] = useState<number | undefined>(undefined);
  const [brand, setBrand] = useState("all");
  const [store, setStore] = useState("local");
  const [sort, setSort] = useState("perGbAsc");
  const [query, setQuery] = useState("");

  const result = trpc.market.offers.useQuery({
    type,
    capacity,
    brand,
    store,
    sort,
    query: query || undefined,
  });

  const data = result.data;
  const rows = data?.offers ?? [];
  const bestPerGb = rows.length ? Math.min(...rows.map(r => r.perGbArs)) : 0;

  const byCapacity = useMemo(() => {
    if (!data) return [];
    return CAPACITIES.map(cap => {
      const candidates = data.offers
        .filter(o => o.capacityGb === cap && o.storeKind !== "international")
        .sort((a, b) => a.perGbArs - b.perGbArs);
      return { capacity: cap, offer: candidates[0] };
    }).filter(item => item.offer);
  }, [data]);

  return (
    <AppShell>
      <PageIntro
        eyebrow="comparador · 12 tiendas locales"
        title="El mismo gigabyte, doce vidrieras distintas."
        description="Filtrá por generación, capacidad, marca y tienda. La tabla ordena por precio por GB para comparar peras con peras: kits, módulos sueltos y distintas velocidades no valen lo mismo."
        actions={
          <Tag tone="acid">
            <Filter className="h-3 w-3" /> {data?.stats.count ?? "—"} ofertas
          </Tag>
        }
      />

      {/* Filtros */}
      <div className="panel mb-3 flex flex-col gap-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 border border-line p-0.5">
            {[
              { k: "all", l: "Todas" },
              { k: "DDR4", l: "DDR4" },
              { k: "DDR5", l: "DDR5" },
            ].map(opt => (
              <button
                key={opt.k}
                onClick={() => {
                  setType(opt.k);
                  if (opt.k === "DDR4" && capacity === 32) setCapacity(undefined);
                  if (opt.k === "DDR5" && capacity === 8) setCapacity(undefined);
                }}
                className={cn(
                  "px-2.5 py-1 text-[10px] uppercase tracking-[0.1em] transition-colors",
                  type === opt.k ? "bg-acid text-background" : "text-mute hover:text-ink",
                )}
              >
                {opt.l}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 border border-line p-0.5">
            <button
              onClick={() => setCapacity(undefined)}
              className={cn(
                "px-2.5 py-1 text-[10px] uppercase tracking-[0.1em]",
                !capacity ? "bg-acid text-background" : "text-mute hover:text-ink",
              )}
            >
              GB
            </button>
            {CAPACITIES.map(cap => (
              <button
                key={cap}
                onClick={() => setCapacity(cap)}
                className={cn(
                  "px-2.5 py-1 text-[10px] uppercase tracking-[0.1em]",
                  capacity === cap ? "bg-acid text-background" : "text-mute hover:text-ink",
                )}
              >
                {cap}
              </button>
            ))}
          </div>

          <label className="flex min-w-[170px] flex-1 items-center gap-2 border border-line bg-panel-2 px-2 py-1.5">
            <Search className="h-3 w-3 text-dim" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="buscar modelo o marca..."
              className="w-full bg-transparent text-[11px] text-ink placeholder:text-dim focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="label flex items-center gap-1">
            <SlidersHorizontal className="h-3 w-3" /> filtros
          </span>
          <select
            value={brand}
            onChange={e => setBrand(e.target.value)}
            className="border border-line bg-panel px-2 py-1 text-[10px] text-ink focus:border-acid focus:outline-none"
          >
            <option value="all">Todas las marcas</option>
            {data?.brands.map(b => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            value={store}
            onChange={e => setStore(e.target.value)}
            className="border border-line bg-panel px-2 py-1 text-[10px] text-ink focus:border-acid focus:outline-none"
          >
            <option value="local">Solo tiendas locales</option>
            <option value="all">Todas (incluye Amazon/Newegg)</option>
            {data?.stores.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={e => setSort(e.target.value)}
            className="border border-line bg-panel px-2 py-1 text-[10px] text-ink focus:border-acid focus:outline-none"
          >
            <option value="perGbAsc">Menor ARS/GB</option>
            <option value="perGbDesc">Mayor ARS/GB</option>
            <option value="priceAsc">Menor precio</option>
            <option value="priceDesc">Mayor precio</option>
            <option value="stockDesc">Más stock</option>
            <option value="nameAsc">Nombre A-Z</option>
          </select>
          <button
            onClick={() => {
              setType("all");
              setCapacity(undefined);
              setBrand("all");
              setStore("local");
              setQuery("");
              setSort("perGbAsc");
            }}
            className="ml-auto border-b border-line text-[10px] text-dim hover:text-acid"
          >
            limpiar
          </button>
        </div>
      </div>

      {/* Resumen del filtro */}
      <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "ofertas", value: data?.stats.count ?? 0, fmt: (v: number) => String(v) },
          { label: "precio mínimo", value: data?.stats.min ?? 0, fmt: formatArs },
          { label: "mediana del filtro", value: data?.stats.median ?? 0, fmt: formatArs },
          { label: "mediana ars/gb", value: data?.stats.medianPerGb ?? 0, fmt: formatArs },
        ].map(item => (
          <div key={item.label} className="panel px-3 py-2">
            <div className="label">{item.label}</div>
            <div className="num mt-1 text-[16px] text-ink">{item.fmt(item.value)}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <Panel
          index="01"
          title="tabla comparativa"
          className="xl:col-span-9"
          bodyClassName="p-0"
          right={<span className="text-[9px] uppercase tracking-[0.1em] text-dim">precios con IVA · sin envío</span>}
        >
          {result.isLoading ? (
            <div className="p-4">
              <LoadingRows rows={10} />
            </div>
          ) : result.isError ? (
            <div className="p-4">
              <ErrorState message="No se pudieron cargar las ofertas." onRetry={() => result.refetch()} />
            </div>
          ) : rows.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="No hay ofertas con esos filtros"
                detail="Probá con otra capacidad, marca o tienda; el catálogo cubre DDR4 8/16 GB y DDR5 16/32 GB."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-[11px]">
                <thead>
                  <tr className="border-b border-line text-[9px] uppercase tracking-[0.1em] text-dim">
                    <th className="px-3 py-2 font-normal">producto</th>
                    <th className="px-3 py-2 font-normal">tienda</th>
                    <th className="px-3 py-2 font-normal">spec</th>
                    <th className="px-3 py-2 text-right font-normal">precio</th>
                    <th className="px-3 py-2 text-right font-normal">ars/gb</th>
                    <th className="px-3 py-2 text-right font-normal">usd/gb</th>
                    <th className="px-3 py-2 text-right font-normal">stock</th>
                    <th className="px-3 py-2 text-right font-normal">fuente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {rows.map(offer => (
                    <tr
                      key={offer.id}
                      className={cn(
                        "group hover:bg-panel-2/70",
                        offer.perGbArs === bestPerGb && "bg-acid/[0.05]",
                      )}
                    >
                      <td className="max-w-[260px] px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          {offer.perGbArs === bestPerGb ? <span className="h-3 w-0.5 bg-acid" /> : null}
                          <span className="truncate text-ink/90">{offer.productName}</span>
                        </div>
                        <div className="mt-0.5 text-[9px] text-dim">{offer.brand}</div>
                      </td>
                      <td className="px-3 py-2">
                        <span className="flex items-center gap-1.5 text-mute">
                          <span className="h-1.5 w-1.5" style={{ background: offer.accent }} />
                          {offer.storeName}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[10px] text-mute">
                        {offer.memoryType} · {offer.capacityGb} GB · {offer.speedMhz}
                      </td>
                      <td className="num px-3 py-2 text-right text-ink">{formatArs(offer.priceArs)}</td>
                      <td className="num px-3 py-2 text-right text-acid">{formatArs(offer.perGbArs)}</td>
                      <td className="num px-3 py-2 text-right text-mute">{formatUsd(offer.perGbUsd)}</td>
                      <td className={cn("num px-3 py-2 text-right", offer.stock === 0 ? "text-alert" : "text-mute")}>
                        {offer.stock === 0 ? "0" : offer.stock}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Tag tone={offer.quality === "relevado" ? "acid" : "muted"} className="px-1 py-0 text-[8px]">
                            {offer.quality === "relevado" ? "real" : "modelo"}
                          </Tag>
                          <a
                            href={offer.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-dim transition-colors hover:text-acid"
                            aria-label={`Ver ${offer.productName} en ${offer.storeName}`}
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-line px-3 py-2 text-[9px] leading-relaxed text-dim">
            Los enlaces llevan al sitio de la tienda o a la búsqueda del modelo. Verificá stock y precio antes de comprar:
            el relevamiento tiene fecha de corte 02.12.2026.
          </div>
        </Panel>

        <div className="space-y-3 xl:col-span-3">
          <Panel index="02" title="distribución de precios" right={<span className="text-[9px] text-dim">top 14</span>}>
            {rows.length ? (
              <ScatterBars offers={rows.slice(0, 14)} />
            ) : (
              <div className="text-[11px] text-dim">Sin datos para graficar.</div>
            )}
            <div className="mt-3 border-t border-line pt-2 text-[9px] leading-relaxed text-dim">
              Cada barra es una oferta del filtro actual. La longitud es el precio absoluto; para comparar
              conveniencia mirá ARS/GB.
            </div>
          </Panel>

          <Panel index="03" title="mejor por capacidad" bodyClassName="p-0">
            <div className="divide-y divide-line/70">
              {byCapacity.map(item => (
                <div key={item.capacity} className="px-3 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="label">{item.capacity} GB</span>
                    <span className="num text-[12px] text-acid">{formatArs(item.offer!.perGbArs)}/GB</span>
                  </div>
                  <div className="mt-1 truncate text-[11px] text-ink/90">{item.offer!.productName}</div>
                  <div className="mt-0.5 flex items-center justify-between text-[9px] text-dim">
                    <span>{item.offer!.storeName}</span>
                    <span className="num">{formatArs(item.offer!.priceArs)}</span>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel index="04" title="lectura rápida">
            <p className="text-[10px] leading-relaxed text-mute">
              {rows.length
                ? `Con los filtros actuales, la diferencia entre la oferta más barata y la más cara es de ${formatArs(
                    (data?.stats.max ?? 0) - (data?.stats.min ?? 0),
                  )}. En DDR5 la dispersión suele explicarse por velocidad, latencia y stock.`
                : "Ajustá los filtros para ver una lectura del conjunto."}
            </p>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
