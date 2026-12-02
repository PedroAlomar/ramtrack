import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export function Panel({
  title,
  index,
  right,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  index?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("panel flex flex-col", className)}>
      <header className="panel-head">
        <div className="flex min-w-0 items-center gap-2">
          {index ? <span className="text-[10px] text-acid/70">{index}</span> : null}
          <span className="label text-foreground/80">{title}</span>
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </header>
      <div className={cn("flex-1 p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Tag({
  children,
  tone = "muted",
  className,
}: {
  children: ReactNode;
  tone?: "acid" | "amber" | "alert" | "cyan" | "muted" | "violet";
  className?: string;
}) {
  const tones: Record<string, string> = {
    acid: "border-acid/40 text-acid bg-acid/10",
    amber: "border-amber/40 text-amber bg-amber/10",
    alert: "border-alert/40 text-alert bg-alert/10",
    cyan: "border-cyan/40 text-cyan bg-cyan/10",
    violet: "border-violet/40 text-violet bg-violet/10",
    muted: "border-line text-mute bg-panel-2",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Delta({
  value,
  suffix = "%",
  className,
  invert = false,
}: {
  value: number;
  suffix?: string;
  className?: string;
  invert?: boolean;
}) {
  const positive = value > 0;
  const zero = Math.abs(value) < 0.05;
  const good = invert ? !positive : positive;
  const Icon = zero ? Minus : positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[11px] num",
        zero ? "text-mute" : good ? "text-acid" : "text-alert",
        className,
      )}
    >
      <Icon className="h-3 w-3" />
      {positive ? "+" : ""}
      {value.toFixed(1)}
      {suffix}
    </span>
  );
}

export function Stat({
  label,
  value,
  unit,
  delta,
  hint,
  quality,
  className,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  delta?: number;
  hint?: ReactNode;
  quality?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col justify-between gap-3 p-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <span className="label">{label}</span>
        {quality}
      </div>
      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="num text-[26px] font-semibold leading-none text-ink sm:text-[30px]">
            {value}
          </span>
          {unit ? <span className="text-[11px] text-mute">{unit}</span> : null}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-mute">
          {typeof delta === "number" ? <Delta value={delta} /> : null}
          {hint ? <span className="leading-tight">{hint}</span> : null}
        </div>
      </div>
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-line pb-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        <div className="label label-acid mb-2 flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 bg-acid" />
          {eyebrow}
        </div>
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-ink sm:text-[26px]">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-mute">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-8 animate-pulse border border-line/60 bg-panel-2"
          style={{ animationDelay: `${i * 60}ms` }}
        />
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="border border-alert/30 bg-alert/5 p-4 text-[12px] text-alert">
      <div className="mb-1 uppercase tracking-[0.14em]">// error de datos</div>
      <p className="text-ink/80">{message}</p>
      {onRetry ? (
        <button onClick={onRetry} className="mt-3 border border-alert/40 px-2 py-1 text-[11px] uppercase">
          Reintentar
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 border border-dashed border-line px-6 py-10 text-center">
      <div className="label text-acid">// sin resultados</div>
      <div className="text-[13px] text-ink">{title}</div>
      <div className="max-w-sm text-[11px] text-mute">{detail}</div>
    </div>
  );
}

export function MiniSpark({ values, color = "var(--acid)" }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - min) / span) * 24}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-6 w-full">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
