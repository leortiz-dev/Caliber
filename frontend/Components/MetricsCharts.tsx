"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

interface MetricRow {
  category: string;
  revenue: number;
  cost: number;
  profit: number;
  units_sold: number;
}

interface Props {
  metrics: MetricRow[];
  lang: "es" | "en";
}

const PIE_COLORS = ["#10b981", "#3b82f6", "#06b6d4", "#f59e0b", "#8b5cf6", "#ec4899"];

export default function MetricsCharts({ metrics, lang }: Props) {
  if (metrics.length === 0) return null;

  const labels =
    lang === "es"
      ? {
          barTitle: "Ingresos vs. Costo vs. Ganancia",
          pieTitle: "Distribución de Ganancia",
          revenue: "Ingresos",
          cost: "Costo",
          profit: "Ganancia",
        }
      : {
          barTitle: "Revenue vs. Cost vs. Profit",
          pieTitle: "Profit Distribution",
          revenue: "Revenue",
          cost: "Cost",
          profit: "Profit",
        };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Gráfica de Barras (2/3 del ancho) */}
      <div className="lg:col-span-2 p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
        <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-4">
          {labels.barTitle}
        </h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={metrics} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis
                dataKey="category"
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
                cursor={{ fill: "#18181b", opacity: 0.6 }}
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
              <Bar dataKey="revenue" name={labels.revenue} fill="#3b82f6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="cost" name={labels.cost} fill="#52525b" radius={[6, 6, 0, 0]} />
              <Bar dataKey="profit" name={labels.profit} fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gráfica de Dona (1/3 del ancho) */}
      <div className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
        <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-4">
          {labels.pieTitle}
        </h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={metrics}
                dataKey="profit"
                nameKey="category"
                cx="50%"
                cy="45%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={4}
                stroke="none"
              >
                {metrics.map((_, idx) => (
                  <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#09090b",
                  border: "1px solid #27272a",
                  borderRadius: "10px",
                  fontSize: "12px",
                  fontFamily: "monospace",
                }}
                formatter={(value) => [`$${Number(value ?? 0).toFixed(2)}`, labels.profit]}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
