"use client";

import { ReactNode, useEffect, useState } from "react";

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

export function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return <div className="h-10" />;

  const w = 120;
  const h = 40;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((d, i) => [
    (i / (data.length - 1)) * w,
    h - ((d - min) / range) * (h - 6) - 3,
  ]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;
  const gid = `spark-${color.replace("#", "")}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full h-10" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

interface Props {
  label: string;
  target: number;
  format: (n: number) => string;
  icon: ReactNode;
  color: string;
  series: number[];
  valueClass?: string;
}

export default function StatCard({ label, target, format, icon, color, series, valueClass = "" }: Props) {
  const animated = useCountUp(target);

  return (
    <div className="relative overflow-hidden p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
      <div
        className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full blur-3xl opacity-20"
        style={{ background: color }}
      />
      <div className="relative flex items-center justify-between text-zinc-400 text-xs mb-3">
        <span>{label}</span>
        {icon}
      </div>
      <p className={`relative text-2xl sm:text-3xl font-mono font-semibold ${valueClass}`}>
        {format(animated)}
      </p>
      <div className="relative mt-3">
        <Sparkline data={series} color={color} />
      </div>
    </div>
  );
}
