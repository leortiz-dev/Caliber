"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export interface TimeseriesRow {
  date: string;
  revenue: number;
  cost: number;
  profit: number;
  units_sold: number;
}

interface Props {
  data: TimeseriesRow[];
  lang: "es" | "en";
}

export default function TimeseriesChart({ data, lang }: Props) {
  if (data.length === 0) return null;

  const labels =
    lang === "es"
      ? {
          title: "Evolución Temporal de Ingresos y Ganancia",
          revenue: "Ingresos",
          profit: "Ganancia",
        }
      : {
          title: "Revenue & Profit Over Time",
          revenue: "Revenue",
          profit: "Profit",
        };

  return (
    <div className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
      <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-4">
        {labels.title}
      </h3>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
            <XAxis
              dataKey="date"
              stroke="#71717a"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#71717a"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `$${v}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#09090b",
                border: "1px solid #27272a",
                borderRadius: "10px",
                fontSize: "12px",
                fontFamily: "monospace",
              }}
              formatter={(value) => [`$${Number(value ?? 0).toFixed(2)}`, ""]}
            />
            <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
            <Area
              type="monotone"
              dataKey="revenue"
              name={labels.revenue}
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#revGrad)"
            />
            <Area
              type="monotone"
              dataKey="profit"
              name={labels.profit}
              stroke="#10b981"
              strokeWidth={2}
              fill="url(#profGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
