"use client";

import MetricsCharts from "../Components/MetricsCharts";
import TimeseriesChart, { TimeseriesRow } from "../Components/TimeseriesChart";
import { useState, useEffect, FormEvent } from "react";
import {
  Activity, Database, FileText, Globe, LogOut,
  Search, Upload, TrendingUp, DollarSign, Package, Sparkles, ShieldCheck, Trash2
} from "lucide-react";
import { dict, Lang } from "../lib/i18n";

const API = "http://127.0.0.1:8000";

interface MetricRow {
  category: string;
  revenue: number;
  cost: number;
  profit: number;
  units_sold: number;
}

interface Source {
  filename: string;
  page: number;
  score: number;
  excerpt: string;
}

interface IndexedDoc {
  filename: string;
  chunks: number;
}

export default function CaliberApp() {
  const [lang, setLang] = useState<Lang>("es");
  const t = dict[lang];

  const [token, setToken] = useState<string | null>(null);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<"etl" | "rag">("etl");
  const [metrics, setMetrics] = useState<MetricRow[]>([]);
  const [timeseries, setTimeseries] = useState<TimeseriesRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [question, setQuestion] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [docs, setDocs] = useState<IndexedDoc[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("caliber_token");
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (token) fetchSummary(token);
  }, [token]);

  async function fetchSummary(jwt: string) {
    const [sumRes, tsRes, docRes] = await Promise.all([
      fetch(`${API}/etl/summary`, { headers: { Authorization: `Bearer ${jwt}` } }),
      fetch(`${API}/etl/timeseries`, { headers: { Authorization: `Bearer ${jwt}` } }),
      fetch(`${API}/rag/documents`, { headers: { Authorization: `Bearer ${jwt}` } }),
    ]);
    if (sumRes.ok) setMetrics(await sumRes.json());
    if (tsRes.ok) setTimeseries(await tsRes.json());
    if (docRes.ok) setDocs(await docRes.json());
    if (sumRes.status === 401 || tsRes.status === 401 || docRes.status === 401) {
      handleLogout();
    }
  }

  async function handleDeleteDoc(filename: string) {
    if (!token) return;
    const res = await fetch(`${API}/rag/documents/${encodeURIComponent(filename)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }, }); if (res.ok) { setStatusMsg(`✓ ${filename} deleted`);
      setSources([]);
      fetchSummary(token);
    }
  }

  async function handleDeleteCategory(category: string) {
    if (!token) return;
    const res = await fetch(`${API}/etl/categories/${encodeURIComponent(category)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }, }); if (res.ok) { setStatusMsg(`✓ ${category} removed`);
      setSelectedCategory("all");
      fetchSummary(token);
    }
  }

  async function handleCategoryChange(cat: string) {
    setSelectedCategory(cat);
    if (!token) return;
    const query = cat === "all" ? "" : `?category=${encodeURIComponent(cat)}`; const res = await fetch(`${API}/etl/timeseries${query}`, { headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setTimeseries(await res.json());
    }
  }

  async function handleAuth(e: FormEvent) {
    e.preventDefault();
    setAuthError("");
    setLoading(true);
    try {
      if (isRegister) {
        const res = await fetch(`${API}/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, full_name: fullName, password }), }); if (!res.ok) { const err = await res.json(); throw new Error(err.detail ||
 "Registration failed"); } setIsRegister(false); setStatusMsg(lang === "es" ? "Cuenta creada. Inicia sesión." : "Account created. Please sign in."); } else { const body = new URLSearchParams({ username: email, password }); const res = await fetch(`${API}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body,
        });
        if (!res.ok) throw new Error(lang === "es" ? "Credenciales inválidas" : "Invalid credentials");
        const data = await res.json();
        localStorage.setItem("caliber_token", data.access_token);
        setToken(data.access_token);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("caliber_token");
    setToken(null);
    setMetrics([]);
    setTimeseries([]);
    setSelectedCategory("all");
    setSources([]);
    setDocs([]);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>, endpoint: "/etl/upload" | "/rag/upload") {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setLoading(true);
    setStatusMsg(t.processing);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }, body: formData, }); const data = await res.json(); if (!res.ok) throw new Error(data.detail ||
 "Upload error"); if (endpoint === "/etl/upload") { setStatusMsg(`✓ ${data.filename}: ${data.rows_loaded} rows loaded (${data.rows_discarded} discarded)`);
        setSelectedCategory("all");
      } else {
        setStatusMsg(`✓ ${data.filename}:${data.chunks_indexed} chunks indexed`);
      }
      fetchSummary(token);
    } catch (err) {
      setStatusMsg(`✕ ${err instanceof Error ? err.message : "Upload error"}`);
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  }

  async function handleRagQuery(e: FormEvent) {
    e.preventDefault();
    if (!question.trim() || !token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/rag/query`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question, top_k: 3 }),
      });
      const data = await res.json();
      setSources(data.sources || []);
    } finally {
      setLoading(false);
    }
  }

  const totalRevenue = metrics.reduce((acc, m) => acc + m.revenue, 0);
  const totalProfit = metrics.reduce((acc, m) => acc + m.profit, 0);
  const totalUnits = metrics.reduce((acc, m) => acc + m.units_sold, 0);

  if (!token) {
    return (
      <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px]" />

        <button
          onClick={() => setLang(lang === "es" ? "en" : "es")}
          className="absolute top-6 right-6 flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-800 bg-zinc-900/70 backdrop-blur text-xs font-mono hover:border-zinc-600 transition"
        >
          <Globe className="w-3.5 h-3.5 text-blue-400" />
          {lang.toUpperCase()}
        </button>

        <div className="w-full max-w-md border border-zinc-800/80 bg-zinc-950/80 backdrop-blur-xl rounded-2xl p-8 shadow-2xl relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Activity className="w-5 h-5 text-zinc-950" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">CALIBER</h1>
            </div>
          </div>

          <form onSubmit={handleAuth} className="mt-8 space-y-4">
            {isRegister && (
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">{t.fullName}</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-blue-500 focus:outline-none text-sm"
                />
              </div>
            )}
            <div>
              <label className="text-xs text-zinc-400 block mb-1.5">{t.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-blue-500 focus:outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1.5">{t.password}</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-blue-500 focus:outline-none text-sm"
              />
            </div>

            {authError && <p className="text-xs text-red-400 font-mono">{authError}</p>}
            {statusMsg && <p className="text-xs text-emerald-400 font-mono">{statusMsg}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 transition font-medium text-sm shadow-lg shadow-blue-600/20 disabled:opacity-50"
            >
              {isRegister ? t.register : t.signIn}
            </button>
          </form>

          <button
            onClick={() => { setIsRegister(!isRegister); setAuthError(""); }}
            className="w-full mt-5 text-xs text-zinc-400 hover:text-zinc-200 transition"
          >
            {isRegister ? t.signIn : t.register}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <header className="border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center">
              <Activity className="w-4 h-4 text-zinc-950" />
            </div>
            <span className="font-bold tracking-tight">CALIBER</span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-400">
              <ShieldCheck className="w-3 h-3" /> pgvector + JWT
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setLang(lang === "es" ? "en" : "es")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:border-zinc-600 text-xs font-mono transition"
            >
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              {lang === "es" ? "ES → EN" : "EN → ES"}
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-900 text-xs text-zinc-400 hover:text-zinc-200 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.logout}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="inline-flex p-1 rounded-xl bg-zinc-900 border border-zinc-800">
            <button
              onClick={() => { setTab("etl"); setStatusMsg(""); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                tab === "etl" ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Database className="w-4 h-4 text-blue-400" />
              {t.tabDashboard}
            </button>
            <button
              onClick={() => { setTab("rag"); setStatusMsg(""); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                tab === "rag" ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Sparkles className="w-4 h-4 text-cyan-400" />
              {t.tabRag}
            </button>
          </div>

          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium transition shadow-lg shadow-blue-600/20">
            <Upload className="w-4 h-4" />
            {tab === "etl" ? t.uploadCsv : t.uploadDoc}
            <input
              type="file"
              className="hidden"
              accept={tab === "etl" ? ".csv,.xlsx,.xls" : ".pdf,.txt"}
              onChange={(e) => handleUpload(e, tab === "etl" ? "/etl/upload" : "/rag/upload")}
            />
          </label>
        </div>

        {statusMsg && (
          <div className="mb-6 px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-900/60 text-xs font-mono text-emerald-400">
            {statusMsg}
          </div>
        )}

        {tab === "etl" ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
                <div className="flex items-center justify-between text-zinc-400 text-xs mb-3">
                  <span>{t.totalRevenue}</span>
                  <DollarSign className="w-4 h-4 text-blue-400" />
                </div>
                <p className="text-3xl font-mono font-semibold">${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
                <div className="flex items-center justify-between text-zinc-400 text-xs mb-3">
                  <span>{t.totalProfit}</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-3xl font-mono font-semibold text-emerald-400">${totalProfit.toLocaleString("en-US", { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
                <div className="flex items-center justify-between text-zinc-400 text-xs mb-3">
                  <span>{t.unitsSold}</span>
                  <Package className="w-4 h-4 text-cyan-400" />
                </div>
                <p className="text-3xl font-mono font-semibold">{totalUnits.toLocaleString("en-US")}</p>
              </div>
            </div>

            <MetricsCharts metrics={metrics} lang={lang} />

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono text-zinc-400 mr-1">
                  {lang === "es" ? "Filtrar serie:" : "Filter series:"}
                </span>
                {["all", ...metrics.map((m) => m.category)].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => handleCategoryChange(cat)}
                    className={`px-3 py-1 rounded-full text-xs font-mono border transition ${
                      selectedCategory === cat
                        ? "bg-blue-600 border-blue-500 text-white"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                    }`}
                  >
                    {cat === "all" ? (lang === "es" ? "Todas" : "All") : cat}
                  </button>
                ))}
              </div>
              <TimeseriesChart data={timeseries} lang={lang} />
            </div>

            <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 overflow-hidden">
              {metrics.length === 0 ? (
                <p className="p-10 text-center text-sm text-zinc-500">{t.noData}</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-zinc-800 text-xs font-mono uppercase text-zinc-400 bg-zinc-900/40">
                    <tr>
                      <th className="px-6 py-3.5">{t.category}</th>
                      <th className="px-6 py-3.5 text-right">{t.revenue}</th>
                      <th className="px-6 py-3.5 text-right">{t.cost}</th>
                      <th className="px-6 py-3.5 text-right">{t.profit}</th>
                      <th className="px-6 py-3.5 text-right">{t.units}</th>
                      <th className="px-6 py-3.5 text-right">{lang === "es" ? "Acción" : "Action"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60 font-mono">
                    {metrics.map((m) => (
                      <tr key={m.category} className="hover:bg-zinc-900/40 transition">
                        <td className="px-6 py-4 font-sans font-medium text-zinc-200">{m.category}</td>
                        <td className="px-6 py-4 text-right">${m.revenue.toFixed(2)}</td>
                        <td className="px-6 py-4 text-right text-zinc-400">${m.cost.toFixed(2)}</td>
                        <td className="px-6 py-4 text-right text-emerald-400">${m.profit.toFixed(2)}</td>
                        <td className="px-6 py-4 text-right">{m.units_sold}</td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDeleteCategory(m.category)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition"
                            title={lang === "es" ? "Eliminar categoría" : "Delete category"}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <form onSubmit={handleRagQuery} className="flex gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={t.askPlaceholder}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-cyan-500 focus:outline-none text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-sm font-medium transition disabled:opacity-50"
              >
                {t.askBtn}
              </button>
            </form>

            {docs.length > 0 && (
              <div className="p-4 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
                <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-3">
                  {lang === "es" ? "Documentos indexados" : "Indexed documents"}
                </h2>
                <div className="space-y-2">
                  {docs.map((d) => (
                    <div
                      key={d.filename}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-900/60 border border-zinc-800/60"
                    >
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-200">
                        <FileText className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{d.filename}</span>
                        <span className="text-zinc-500">({d.chunks} chunks)</span>
                      </div>
                      <button
                        onClick={() => handleDeleteDoc(d.filename)}
                        className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition"
                        title={lang === "es" ? "Eliminar documento" : "Delete document"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sources.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-400">{t.sources}</h2>
                {sources.map((s, idx) => (
                  <div key={idx} className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 hover:border-cyan-500/40 transition">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
                        <FileText className="w-3.5 h-3.5" />
                        <span>{s.filename}</span>
                        <span className="text-zinc-600">•</span>
                        <span className="text-zinc-400">{t.page} {s.page}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-emerald-400">
                        score: {s.score}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-300 leading-relaxed">{s.excerpt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
