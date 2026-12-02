import { Link, useLocation } from "wouter";
import {
  Activity,
  BookOpen,
  Globe2,
  LayoutDashboard,
  Lightbulb,
  LineChart,
  Moon,
  Sun,
  Table2,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";
import { formatArs, formatUsd } from "@shared/market";

const NAV = [
  { n: "01", href: "/", label: "Inicio", short: "Inicio", icon: LayoutDashboard },
  { n: "02", href: "/comparador", label: "Comparador", short: "Comparar", icon: Table2 },
  { n: "03", href: "/historico", label: "Series históricas", short: "Series", icon: LineChart },
  { n: "04", href: "/internacional", label: "Argentina vs. mundo", short: "Mundo", icon: Globe2 },
  { n: "05", href: "/insights", label: "Insights y ventas", short: "Insights", icon: Lightbulb },
  { n: "06", href: "/metodologia", label: "Metodología", short: "Método", icon: BookOpen },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="relative grid h-8 w-8 place-items-center bg-acid text-[13px] font-extrabold text-background">
        R/
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block text-[15px] font-bold tracking-tight text-ink">RAM.AR</span>
          <span className="label mt-1 block text-[8px] tracking-[0.2em]">observatorio</span>
        </span>
      )}
    </Link>
  );
}

function FxTicker() {
  const { data } = trpc.market.summary.useQuery(undefined, { staleTime: 60_000 });
  const items = data
    ? [
        { k: "USD OFICIAL", v: formatArs(data.fx.official) },
        { k: "USD BLUE", v: formatArs(data.fx.blue) },
        { k: "USD TARJETA", v: formatArs(data.fx.card) },
        { k: "USD MEP", v: formatArs(data.fx.mep) },
        { k: "DDR5 16GB", v: formatArs(data.kpis.medianDdr5Ars) },
        { k: "ÍNDICE USD", v: `${data.kpis.indexUsd} pts` },
        { k: "MEJOR ARS/GB", v: data.kpis.bestOffer ? formatArs(data.kpis.bestOffer.perGb) : "—" },
        { k: "AMAZON 16GB", v: formatUsd(data.kpis.intlUsdDdr5) },
      ]
    : [{ k: "CARGANDO", v: "···" }];
  const doubled = [...items, ...items];
  return (
    <div className="scan relative hidden flex-1 overflow-hidden border-x border-line px-3 py-1.5 md:block">
      <div className="ticker-track gap-6 whitespace-nowrap">
        {doubled.map((item, i) => (
          <span key={`${item.k}-${i}`} className="inline-flex items-baseline gap-2 text-[10px]">
            <span className="text-dim">{item.k}</span>
            <span className="num text-ink/90">{item.v}</span>
            <span className="text-line-strong">/</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function ThemeButton() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      aria-label="Cambiar tema"
      className="grid h-7 w-7 place-items-center border border-line text-mute transition-colors hover:border-acid/50 hover:text-acid"
    >
      {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
    </button>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { data } = trpc.market.summary.useQuery(undefined, { staleTime: 60_000 });
  const active = NAV.find(item => (item.href === "/" ? location === "/" : location.startsWith(item.href)));
  const cutoff = data?.cutoff.split("-").reverse().join(".") ?? "—";

  useEffect(() => {
    document.title = `${active?.label ?? "Inicio"} · RAM.AR`;
  }, [active?.label]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex">
        {/* Riel lateral */}
        <aside className="sticky top-0 hidden h-screen w-[218px] shrink-0 flex-col border-r border-line bg-sidebar lg:flex">
          <div className="flex h-14 items-center border-b border-line px-4">
            <Logo />
          </div>

          <nav className="flex-1 py-3">
            {NAV.map(item => {
              const isActive = item.href === "/" ? location === "/" : location.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center gap-3 px-4 py-2.5 text-[12px] transition-colors",
                    isActive ? "bg-acid/10 text-ink" : "text-mute hover:bg-panel-2 hover:text-ink",
                  )}
                >
                  <span
                    className={cn(
                      "text-[9px] tracking-wider",
                      isActive ? "text-acid" : "text-dim group-hover:text-mute",
                    )}
                  >
                    {item.n}
                  </span>
                  <item.icon className={cn("h-3.5 w-3.5", isActive ? "text-acid" : "text-dim")} />
                  <span className="flex-1">{item.label}</span>
                  {isActive ? <span className="h-3 w-1 bg-acid" /> : null}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-line p-4">
            <div className="label mb-2">estado del dataset</div>
            <div className="flex items-center gap-2 text-[10px] text-mute">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping bg-acid opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 bg-acid" />
              </span>
              <span className="uppercase tracking-[0.12em]">
                {data?.source === "database" ? "db conectada" : "modo seed"}
              </span>
            </div>
            <div className="mt-2 space-y-1 text-[10px] text-dim">
              <div className="flex justify-between">
                <span>tiendas</span>
                <span className="num text-mute">{data?.kpis.stores ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>ofertas</span>
                <span className="num text-mute">{data?.kpis.offers ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>corte</span>
                <span className="num text-mute">{cutoff}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Contenido */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-background/95 px-3 backdrop-blur sm:px-5">
            <div className="lg:hidden">
              <Logo compact />
            </div>
            <span className="text-[10px] uppercase tracking-[0.12em] text-ink lg:hidden">
              {active?.short ?? "Inicio"}
            </span>
            <div className="hidden items-center gap-2 text-[10px] uppercase tracking-[0.14em] lg:flex">
              <span className="text-dim">RAM.AR</span>
              <span className="text-line-strong">/</span>
              <span className="text-ink">{active?.label ?? "Inicio"}</span>
              <span className="ml-2 text-dim">[{active?.n ?? "01"}]</span>
            </div>
            <FxTicker />
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-1.5 border border-line px-2 py-1 text-[9px] uppercase tracking-[0.14em] text-mute sm:flex">
                <Activity className="h-3 w-3 text-acid" />
                dic 2026
              </span>
              <ThemeButton />
            </div>
          </header>

          <main className="grid-bg min-h-[calc(100vh-3.5rem)] flex-1 px-3 pb-24 pt-4 sm:px-5 lg:pb-8">
            <div className="mx-auto w-full max-w-[1440px]">{children}</div>
            <footer className="mx-auto mt-8 flex w-full max-w-[1440px] flex-col justify-between gap-2 border-t border-line pt-4 text-[10px] text-dim sm:flex-row">
              <span>
                RAM.AR · proyecto de ciencia de datos · precios en ARS con IVA, sin envío · corte 02.12.2026
              </span>
              <span>series 2024-2026 modeladas y calibradas · no constituye asesoramiento de compra</span>
            </footer>
          </main>
        </div>
      </div>

      {/* Nav móvil */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-line bg-sidebar/95 backdrop-blur lg:hidden">
        {NAV.map(item => {
          const isActive = item.href === "/" ? location === "/" : location.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 py-2 text-[8px] uppercase tracking-[0.08em]",
                isActive ? "text-acid" : "text-dim",
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.short}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
