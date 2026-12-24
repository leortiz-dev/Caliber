"use client";

import { ReactNode } from "react";
import { Trophy, Percent, AlertTriangle, Package, Sparkles } from "lucide-react";
import { dict, Lang } from "../lib/i18n";

interface MetricRow {
  category: string;
  revenue: number;
  cost: number;
  profit: number;
  units_sold: number;
}

interface Props {
  metrics: MetricRow[];
  lang: Lang;
}

interface Insight {
  icon: ReactNode;
  tone: string;
  text: string;
}

const fillTpl = (tpl: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((acc, [k, v]) => acc.replace(`{${k}}`, v), tpl);

export default function Insights({ metrics, lang }: Props) {
  const t = dict[lang];
  if (metrics.length === 0) return null;

  const withMargin = metrics
    .filter((m) => m.revenue > 0)
    .map((m) => ({ ...m, margin: (m.profit / m.revenue) * 100 }))
    .sort((a, b) => a.margin - b.margin);

  const topProfit = [...metrics].sort((a, b) => b.profit - a.profit)[0];
  const topUnits = [...metrics].sort((a, b) => b.units_sold - a.units_sold)[0];
  const lowMargin = withMargin[0];
  const highMargin = withMargin[withMargin.length - 1];
  const negative = metrics.filter((m) => m.profit < 0);

  const items: Insight[] = [];

  if (topProfit && topProfit.profit > 0) {
    items.push({
      icon: <Trophy className="w-4 h-4 text-emerald-400" />,
      tone: "border-emerald-500/20",
      text: fillTpl(t.insTopProfit, {
        x: topProfit.category,
        y: `$${topProfit.profit.toLocaleString("en-US", { maximumFractionDigits: 0 })}`,
      }),
    });
  }
  if (highMargin && highMargin.category !== lowMargin?.category) {
    items.push({
      icon: <Percent className="w-4 h-4 text-amber-400" />,
      tone: "border-amber-500/20",
      text: fillTpl(t.insTopMargin, { x: highMargin.category, y: `${highMargin.margin.toFixed(1)}%` }),
    });
  }
  if (lowMargin && lowMargin.margin < 20) {
    items.push({
      icon: <AlertTriangle className="w-4 h-4 text-red-400" />,
      tone: "border-red-500/20",
      text: fillTpl(t.insLowMargin, { x: lowMargin.category, y: `${lowMargin.margin.toFixed(1)}%` }),
    });
  }
  if (negative.length > 0) {
    items.push({
      icon: <AlertTriangle className="w-4 h-4 text-red-400" />,
      tone: "border-red-500/20",
      text: fillTpl(t.insNegative, { x: negative.map((m) => m.category).join(", ") }),
    });
  }
  if (topUnits && topUnits.units_sold > 0) {
    items.push({
      icon: <Package className="w-4 h-4 text-cyan-400" />,
      tone: "border-cyan-500/20",
      text: fillTpl(t.insTopUnits, { x: topUnits.category, y: topUnits.units_sold.toLocaleString("en-US") }),
    });
  }

  if (items.length === 0) items.push({ icon: <Sparkles className="w-4 h-4 text-blue-400" />, tone: "border-blue-500/20", text: t.insNone });

  return (
    <section className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
      <h3 className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400 mb-4">
        <Sparkles className="w-3.5 h-3.5 text-blue-400" /> {t.insightsTitle}
      </h3>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((it, i) => (
          <li key={i} className={`flex gap-3 items-start p-3.5 rounded-xl border ${it.tone} bg-zinc-900/40 text-sm text-zinc-300`}>
            <span className="mt-0.5 shrink-0">{it.icon}</span>
            <span>{it.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
