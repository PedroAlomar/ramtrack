import { useMemo, useState } from "react";
import { Calculator, Globe2, Package, Plane, Ship, TrendingUp } from "lucide-react";
import AppShell from "@/components/AppShell";
import { IntlChart } from "@/components/charts";
import { ErrorState, LoadingRows, PageIntro, Panel, Tag } from "@/components/kit";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { formatArs, formatUsd } from "@shared/market";

type FxKey = "official" | "card" | "mep" | "blue";

const FX_LABELS: Record<FxKey, string> = {
  official: "Oficial",
  card: "Tarjeta (+30%)",
  mep: "MEP",
  blue: "Blue",
};

export default function Internacional() {
  const intl = trpc.market.international.useQuery();
  const [familyKey, setFamilyKey] = useState("ddr5_16");
  const [priceUsd, setPriceUsd] = useState(264);
  const [shipping, setShipping] = useState(35);
  const [fxKey, setFxKey] = useState<FxKey>("card");
  const [duty, setDuty] = useState(35);
  const [vat, setVat] = useState(21);
  const [handling, setHandling] = useState(12);
  const [franchise, setFranchise] = useState(true);

  const data = intl.data;
  const active = data?.families.find(f => f.key === familyKey);
  const fx = data ? data.fx[fxKey] : 0;

  const calc = useMemo(() => {
    const cif = priceUsd + shipping;
    const appliesDuty = franchise ? cif > 400 : true;
    const dutyBase = franchise ? Math.max(0, cif - 400) : cif;
    const dutyValue = appliesDuty ? (dutyBase * duty) / 100 : 0;
    const vatBase = cif + dutyValue + handling;
    const vatValue = (vatBase * vat) / 100;
    const totalUsd = vatBase + vatValue;
    const totalArs = totalUsd * fx;
    const local = active?.localArs ?? 0;
    const diff = local ? ((totalArs - local) / local) * 100 : 0;
    return { cif, dutyValue, vatValue, totalUsd, totalArs, local, diff, appliesDuty };
  }, [priceUsd, shipping, duty, vat, handling, franchise, fx, active]);

  const intlChart = useMemo(() => {
    if (!active) return [];
    return active.intlSeries.map(row => ({
      month: row.month,
      local: Math.round((active.localSeries.find(l => l.month === row.month)?.priceUsd ?? 0) / active.capacityGb * 100) / 100,
      intl: Math.round((row.usd / active.capacityGb) * 100) / 100,
      newegg: row.newegg ? Math.round((row.newegg / active.capacityGb) * 100) / 100 : null,
    }));
  }, [active]);

  return (
    <AppShell>
      <PageIntro
        eyebrow="argentina vs. mundo · usd por gb"
        title="Acá el gigabyte llega con impuestos, flete y tipo de cambio."
        description="La comparación en dólares por GB separa lo que cuesta la memoria de lo que cuesta traerla. Después, la calculadora suma arancel, IVA, envío y el dólar que realmente vas a pagar."
        actions={<Tag tone="cyan"><Globe2 className="h-3 w-3" /> amazon · newegg</Tag>}
      />

      {intl.isLoading ? (
        <LoadingRows rows={8} />
      ) : intl.isError || !data ? (
        <ErrorState message="No se pudo cargar la comparación internacional." onRetry={() => intl.refetch()} />
      ) : (
        <div className="space-y-3">
          {/* Tabla comparativa */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {data.families.map(family => (
              <button
                key={family.key}
                onClick={() => setFamilyKey(family.key)}
                className={cn(
                  "panel p-3 text-left transition-colors",
                  familyKey === family.key ? "border-acid/60 bg-acid/[0.04]" : "hover:border-line-strong",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="label">{family.shortLabel}</span>
                  <Tag tone={family.gap > 0 ? "alert" : "acid"}>
                    {family.gap > 0 ? "+" : ""}
                    {family.gap.toFixed(0)}%
                  </Tag>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="num text-[20px] text-ink">{formatUsd(family.localPerGbUsd)}</span>
                  <span className="text-[10px] text-dim">/GB acá</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-mute">
                  <span>Amazon {formatUsd(family.intlPerGbUsd)}/GB</span>
                  <span className="num">{formatArs(family.localArs)}</span>
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
            <Panel
              index="01"
              title={`brecha en usd/gb · ${active?.shortLabel ?? ""}`}
              className="xl:col-span-7"
              right={
                <div className="flex items-center gap-3 text-[9px] uppercase tracking-[0.1em]">
                  <span className="flex items-center gap-1 text-mute"><span className="h-0.5 w-3 bg-acid" /> Argentina</span>
                  <span className="flex items-center gap-1 text-mute"><span className="h-0.5 w-3 bg-cyan" /> Amazon</span>
                </div>
              }
              bodyClassName="px-2 pb-2 pt-4 sm:px-3"
            >
              <IntlChart data={intlChart} />
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-2 pt-2 text-[10px] text-dim">
                <span>
                  brecha actual:{" "}
                  <span className={cn("num", (active?.gap ?? 0) > 0 ? "text-alert" : "text-acid")}>
                    {(active?.gap ?? 0) > 0 ? "+" : ""}
                    {active?.gap}%
                  </span>
                </span>
                <span className="ml-auto">precio local convertido al oficial de cada mes</span>
              </div>
            </Panel>

            <Panel index="02" title="por qué la brecha existe" className="xl:col-span-5">
              <div className="space-y-3 text-[11px] leading-relaxed text-mute">
                <p>
                  En diciembre 2026, un módulo DDR5 16 GB cuesta alrededor de{" "}
                  <span className="text-ink">USD 264</span> en Amazon, pero acá la mediana supera los{" "}
                  <span className="text-acid">{formatArs(active?.localArs ?? 0)}</span>.
                </p>
                <p>
                  Parte de la diferencia es el tipo de cambio y los impuestos; otra parte es el costo de reposición:
                  las tiendas compraron stock meses atrás y lo reponen a precios internacionales que no paran de subir.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="border border-line p-2">
                    <div className="text-[9px] text-dim">local · usd oficial</div>
                    <div className="num mt-1 text-[15px] text-ink">{formatUsd(active?.localUsd ?? 0)}</div>
                  </div>
                  <div className="border border-line p-2">
                    <div className="text-[9px] text-dim">amazon · lista</div>
                    <div className="num mt-1 text-[15px] text-cyan">{formatUsd(active?.intlUsd ?? 0)}</div>
                  </div>
                </div>
                <div className="border border-amber/30 bg-amber/[0.04] p-2 text-[10px] text-amber">
                  La brecha no es arbitraje automático: traer una memoria puede terminar siendo más caro que comprarla acá.
                </div>
              </div>
            </Panel>
          </div>

          {/* Calculadora */}
          <Panel
            index="03"
            title="calculadora de importación"
            right={<Tag tone="acid"><Calculator className="h-3 w-3" /> interactiva</Tag>}
            bodyClassName="p-0"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="space-y-4 border-b border-line p-4 lg:col-span-5 lg:border-b-0 lg:border-r">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="label">precio del producto (USD)</span>
                    <input
                      type="number"
                      min={1}
                      value={priceUsd}
                      onChange={e => setPriceUsd(Number(e.target.value) || 0)}
                      className="mt-1 w-full border border-line bg-panel-2 px-2 py-1.5 text-[12px] text-ink focus:border-acid focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="label">envío + seguro (USD)</span>
                    <input
                      type="number"
                      min={0}
                      value={shipping}
                      onChange={e => setShipping(Number(e.target.value) || 0)}
                      className="mt-1 w-full border border-line bg-panel-2 px-2 py-1.5 text-[12px] text-ink focus:border-acid focus:outline-none"
                    />
                  </label>
                </div>

                <div>
                  <span className="label">tipo de cambio</span>
                  <div className="mt-1 grid grid-cols-2 gap-1">
                    {(Object.keys(FX_LABELS) as FxKey[]).map(key => (
                      <button
                        key={key}
                        onClick={() => setFxKey(key)}
                        className={cn(
                          "flex items-center justify-between border px-2 py-1.5 text-[10px]",
                          fxKey === key ? "border-acid bg-acid/10 text-acid" : "border-line text-mute hover:text-ink",
                        )}
                      >
                        <span>{FX_LABELS[key]}</span>
                        <span className="num">{formatArs(data.fx[key])}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="label">arancel %</span>
                    <input
                      type="number"
                      min={0}
                      value={duty}
                      onChange={e => setDuty(Number(e.target.value) || 0)}
                      className="mt-1 w-full border border-line bg-panel-2 px-2 py-1.5 text-[12px] text-ink focus:border-acid focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="label">iva %</span>
                    <input
                      type="number"
                      min={0}
                      value={vat}
                      onChange={e => setVat(Number(e.target.value) || 0)}
                      className="mt-1 w-full border border-line bg-panel-2 px-2 py-1.5 text-[12px] text-ink focus:border-acid focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="label">gestión USD</span>
                    <input
                      type="number"
                      min={0}
                      value={handling}
                      onChange={e => setHandling(Number(e.target.value) || 0)}
                      className="mt-1 w-full border border-line bg-panel-2 px-2 py-1.5 text-[12px] text-ink focus:border-acid focus:outline-none"
                    />
                  </label>
                </div>

                <label className="flex items-start gap-2 border border-line p-2 text-[10px] text-mute">
                  <input
                    type="checkbox"
                    checked={franchise}
                    onChange={e => setFranchise(e.target.checked)}
                    className="mt-0.5 accent-[var(--acid)]"
                  />
                  <span>
                    Aplicar franquicia courier de USD 400: si el CIF no supera ese monto, no se paga arancel (sí IVA).
                  </span>
                </label>

                <div className="flex flex-wrap gap-2 text-[9px] text-dim">
                  <span className="flex items-center gap-1"><Ship className="h-3 w-3" /> envío puerta a puerta</span>
                  <span className="flex items-center gap-1"><Plane className="h-3 w-3" /> courier internacional</span>
                  <span className="flex items-center gap-1"><Package className="h-3 w-3" /> 1 módulo</span>
                </div>
              </div>

              <div className="p-4 lg:col-span-7">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <div className="label">cif</div>
                    <div className="num mt-1 text-[13px] text-ink">{formatUsd(calc.cif)}</div>
                  </div>
                  <div>
                    <div className="label">arancel</div>
                    <div className="num mt-1 text-[13px] text-ink">{formatUsd(calc.dutyValue)}</div>
                  </div>
                  <div>
                    <div className="label">iva</div>
                    <div className="num mt-1 text-[13px] text-ink">{formatUsd(calc.vatValue)}</div>
                  </div>
                  <div>
                    <div className="label">total usd</div>
                    <div className="num mt-1 text-[13px] text-amber">{formatUsd(calc.totalUsd)}</div>
                  </div>
                </div>

                <div className="mt-4 border-t border-line pt-3">
                  <div className="label">costo final puesto en casa</div>
                  <div className="num mt-1 text-[30px] leading-none text-ink">{formatArs(calc.totalArs)}</div>
                  <div className="mt-1 text-[10px] text-dim">
                    al dólar {FX_LABELS[fxKey].toLowerCase()} ({formatArs(fx)}) · {calc.appliesDuty ? "paga arancel" : "franquicia aplicada"}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="border border-line p-2.5">
                    <div className="label">referencia local</div>
                    <div className="num mt-1 text-[16px] text-acid">{formatArs(calc.local)}</div>
                    <div className="text-[9px] text-dim">{active?.label}</div>
                  </div>
                  <div className={cn("border p-2.5", calc.diff > 0 ? "border-acid/40 bg-acid/[0.04]" : "border-amber/40 bg-amber/[0.04]")}>
                    <div className="label">veredicto</div>
                    <div className={cn("mt-1 text-[14px] font-semibold", calc.diff > 0 ? "text-acid" : "text-amber")}>
                      {calc.diff > 0 ? "Conviene comprar acá" : "Importar sale más barato"}
                    </div>
                    <div className="mt-0.5 text-[9px] text-mute">
                      {calc.diff > 0 ? `${formatArs(calc.totalArs - calc.local)} menos en la tienda local` : `ahorrás ${formatArs(calc.local - calc.totalArs)} vs. local`}
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-[9px] leading-relaxed text-dim">
                  Supuestos: arancel {duty}%, IVA {vat}%, gestión USD {handling}. No incluye retenciones bancarias,
                  demoras ni riesgo cambiario. Con franquicia, el arancel aplica solo al excedente de USD 400 del CIF
                  (producto + envío); el IVA se calcula sobre CIF + arancel + gestión. Es una estimación, no una
                  liquidación aduanera.
                </p>
              </div>
            </div>
          </Panel>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                icon: TrendingUp,
                title: "La suba internacional",
                body: "PCPartPicker: el kit DDR5 2×16 GB pasó de USD 112 en enero 2025 a USD 687 en noviembre 2026. DDR4 se estabilizó desde febrero 2026.",
              },
              {
                icon: Globe2,
                title: "Qué compara este tablero",
                body: "Precio local en USD por GB contra el precio de lista de Amazon y Newegg. No incluye envío ni impuestos: eso lo agrega la calculadora.",
              },
              {
                icon: Calculator,
                title: "Cómo usar el veredicto",
                body: "Cambiá el tipo de cambio y la franquicia. Con dólar tarjeta y envío alto, casi siempre gana el local; con MEP y franquicia, la balanza se acerca.",
              },
            ].map(item => (
              <div key={item.title} className="panel p-3">
                <item.icon className="h-4 w-4 text-acid" />
                <div className="mt-2 text-[12px] text-ink">{item.title}</div>
                <p className="mt-1 text-[10px] leading-relaxed text-mute">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
