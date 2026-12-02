import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatArs, formatMonth, formatUsd } from "@shared/market";

const axis = {
  stroke: "var(--line)",
  tick: { fill: "var(--mute)", fontSize: 10, fontFamily: "JetBrains Mono, monospace" },
  tickLine: false,
  axisLine: { stroke: "var(--line)" },
};

export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
  labelFormatter,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string; dataKey?: string }>;
  label?: string;
  formatter?: (value: number, name?: string) => string;
  labelFormatter?: (label: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="border border-line-strong bg-panel/95 px-2.5 py-2 shadow-[0_0_0_1px_rgba(0,0,0,0.3)] backdrop-blur">
      <div className="label mb-1.5 text-acid">
        {labelFormatter ? labelFormatter(String(label)) : formatMonth(String(label))}
      </div>
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={`${entry.dataKey}-${i}`} className="flex items-center gap-2 text-[11px]">
            <span className="h-1.5 w-1.5" style={{ background: entry.color }} />
            <span className="text-mute">{entry.name}</span>
            <span className="num ml-auto text-ink">
              {formatter ? formatter(Number(entry.value), entry.name) : Number(entry.value).toLocaleString("es-AR")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface IndexPoint {
  month: string;
  ddr5: number;
  ddr4: number;
  usd: number;
}

export function IndexChart({ data }: { data: IndexPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={252}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="month" {...axis} tickFormatter={(v: string) => formatMonth(v)} interval={5} />
        <YAxis {...axis} width={44} />
        <ReferenceLine y={100} stroke="var(--line-strong)" strokeDasharray="3 3" />
        <Tooltip content={<ChartTooltip formatter={v => `${Math.round(v)} pts`} />} cursor={{ stroke: "var(--acid)", strokeDasharray: "3 3" }} />
        <Line type="monotone" dataKey="ddr5" name="DDR5 16GB" stroke="var(--acid)" strokeWidth={2} dot={false} activeDot={{ r: 3 }} />
        <Line type="monotone" dataKey="ddr4" name="DDR4 8GB" stroke="var(--cyan)" strokeWidth={1.5} dot={false} />
        <Line type="monotone" dataKey="usd" name="DDR5 en USD" stroke="var(--amber)" strokeWidth={1.2} strokeDasharray="4 3" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function PricePerGbChart({
  data,
}: {
  data: Array<{ shortLabel: string; perGbArs: number; type: string }>;
}) {
  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 34, left: 4, bottom: 0 }} barSize={18}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" horizontal={false} />
        <XAxis type="number" {...axis} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
        <YAxis type="category" dataKey="shortLabel" {...axis} width={86} />
        <Tooltip content={<ChartTooltip formatter={v => `${formatArs(v)}/GB`} />} cursor={{ fill: "var(--acid)", fillOpacity: 0.05 }} />
        <Bar dataKey="perGbArs" name="ARS por GB" radius={[0, 1, 1, 0]}>
          {data.map(row => (
            <Cell key={row.shortLabel} fill={row.type === "DDR5" ? "var(--acid)" : "var(--cyan)"} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export interface ShareSlice {
  name: string;
  share: number;
  accent: string;
  units: number;
}

export function ShareDonut({ data }: { data: ShareSlice[] }) {
  const top = data.slice(0, 6);
  const rest = data.slice(6);
  const slices = rest.length
    ? [...top, { name: "Resto", share: rest.reduce((a, b) => a + b.share, 0), accent: "var(--dim)", units: rest.reduce((a, b) => a + b.units, 0) }]
    : top;
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row">
      <div className="h-[190px] w-full sm:w-[190px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="share"
              nameKey="name"
              innerRadius={54}
              outerRadius={82}
              paddingAngle={2}
              stroke="var(--panel)"
              strokeWidth={2}
            >
              {slices.map(slice => (
                <Cell key={slice.name} fill={slice.accent} fillOpacity={0.9} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip formatter={v => `${v.toFixed(1)}%`} labelFormatter={l => l} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-full flex-1 space-y-1.5">
        {slices.map(slice => (
          <div key={slice.name} className="flex items-center gap-2 text-[11px]">
            <span className="h-1.5 w-1.5 shrink-0" style={{ background: slice.accent }} />
            <span className="truncate text-mute">{slice.name}</span>
            <span className="num ml-auto text-ink">{slice.share.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface StoreSeriesRow {
  month: string;
  [key: string]: number | string;
}

export function StoreSeriesChart({
  data,
  lines,
  height = 300,
  unit = "ars",
}: {
  data: StoreSeriesRow[];
  lines: Array<{ key: string; name: string; color: string; dashed?: boolean }>;
  height?: number;
  unit?: "ars" | "usd";
}) {
  const fmt = (v: number) => (unit === "usd" ? formatUsd(v) : formatArs(v));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 10, left: 2, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="month" {...axis} tickFormatter={(v: string) => formatMonth(v)} interval={5} />
        <YAxis
          {...axis}
          width={54}
          tickFormatter={(v: number) =>
            unit === "usd"
              ? `$${Math.round(v)}`
              : v >= 1_000_000
                ? `${(v / 1_000_000).toFixed(1)}M`
                : `${Math.round(v / 1000)}k`
          }
        />
        <Tooltip content={<ChartTooltip formatter={v => fmt(v)} />} cursor={{ stroke: "var(--acid)", strokeDasharray: "3 3" }} />
        {lines.map(line => (
          <Line
            key={line.key}
            type="monotone"
            dataKey={line.key}
            name={line.name}
            stroke={line.color}
            strokeWidth={line.dashed ? 1.2 : 1.8}
            strokeDasharray={line.dashed ? "4 3" : undefined}
            dot={false}
            activeDot={{ r: 3 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function IntlChart({
  data,
  height = 280,
}: {
  data: Array<{ month: string; local: number; intl: number; newegg?: number | null }>;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 10, left: 2, bottom: 0 }}>
        <defs>
          <linearGradient id="localGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--acid)" stopOpacity={0.22} />
            <stop offset="100%" stopColor="var(--acid)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="month" {...axis} tickFormatter={(v: string) => formatMonth(v)} interval={5} />
        <YAxis {...axis} width={40} tickFormatter={(v: number) => `$${Math.round(v)}`} />
        <Tooltip content={<ChartTooltip formatter={v => `${formatUsd(v)}/GB`} />} />
        <Area type="monotone" dataKey="local" name="Argentina" stroke="var(--acid)" strokeWidth={2} fill="url(#localGrad)" />
        <Line type="monotone" dataKey="intl" name="Amazon US" stroke="var(--cyan)" strokeWidth={1.8} dot={false} />
        <Line type="monotone" dataKey="newegg" name="Newegg" stroke="var(--violet)" strokeWidth={1.2} strokeDasharray="4 3" dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SalesChart({
  data,
  height = 250,
}: {
  data: Array<{ month: string; units: number; avgTicket: number }>;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 4, left: -6, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="month" {...axis} tickFormatter={(v: string) => formatMonth(v)} interval={5} />
        <YAxis yAxisId="left" {...axis} width={40} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
        <YAxis
          yAxisId="right"
          orientation="right"
          {...axis}
          width={48}
          tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
        />
        <Tooltip
          content={
            <ChartTooltip
              formatter={(v, name) => (name === "unidades" ? `${Math.round(v).toLocaleString("es-AR")}` : formatArs(v))}
            />
          }
        />
        <Bar yAxisId="left" dataKey="units" name="unidades" fill="var(--acid)" fillOpacity={0.55} barSize={6} />
        <Line yAxisId="right" type="monotone" dataKey="avgTicket" name="ticket promedio" stroke="var(--amber)" strokeWidth={1.6} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function StoreSalesChart({
  data,
  series,
  height = 260,
}: {
  data: Array<Record<string, string | number>>;
  series: Array<{ storeId: string; name: string; accent: string }>;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="month" {...axis} tickFormatter={(v: string) => formatMonth(v)} interval={5} />
        <YAxis {...axis} width={44} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
        <Tooltip
          content={<ChartTooltip formatter={v => `${Math.round(v).toLocaleString("es-AR")} u.`} />}
        />
        {series.map(item => (
          <Area
            key={item.storeId}
            type="monotone"
            dataKey={item.storeId}
            name={item.name}
            stackId="1"
            stroke={item.accent}
            strokeWidth={1}
            fill={item.accent}
            fillOpacity={0.22}
          />
        ))}
        <Area
          type="monotone"
          dataKey="otros"
          name="Resto"
          stackId="1"
          stroke="var(--dim)"
          strokeWidth={1}
          fill="var(--dim)"
          fillOpacity={0.18}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ScatterBars({ offers }: { offers: Array<{ priceArs: number; storeName: string; accent: string }> }) {
  const max = Math.max(...offers.map(o => o.priceArs), 1);
  return (
    <div className="space-y-1.5">
      {offers.slice(0, 14).map((offer, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-24 truncate text-[10px] text-mute">{offer.storeName}</span>
          <div className="relative h-2 flex-1 bg-panel-2">
            <div
              className="absolute inset-y-0 left-0"
              style={{ width: `${(offer.priceArs / max) * 100}%`, background: offer.accent, opacity: 0.75 }}
            />
          </div>
          <span className="num w-20 text-right text-[10px] text-ink">{formatArs(offer.priceArs)}</span>
        </div>
      ))}
    </div>
  );
}
