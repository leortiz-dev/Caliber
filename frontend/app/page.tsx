"use client";

import MetricsCharts from "../Components/MetricsCharts";
import TimeseriesChart, { TimeseriesRow } from "../Components/TimeseriesChart";
import { useState, useEffect, useRef, FormEvent, DragEvent, ReactNode, KeyboardEvent } from "react";
import {
  Database, FileText, Globe, LogOut, Search, Upload, TrendingUp,
  DollarSign, Package, Sparkles, Trash2, Percent, CheckCircle2, XCircle, Lightbulb, Inbox,
} from "lucide-react";
import { dict, Lang } from "../lib/i18n";
import AppShell from "../Components/AppShell";
import Logo from "../Components/Logo";
import StatCard from "../Components/StatCard";
import Insights from "../Components/Insights";
import CommandPalette, { Command } from "../Components/CommandPalette";

const API = "http://127.0.0.1:8000";
const TOKEN_KEY = "caliber_token";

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

type Tab = "etl" | "rag";
type Toast = { kind: "ok" | "error"; text: string } | null;

const money = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fill = (template: string, value: string) => template.replace("{x}", value);

/* ---------- Componentes de presentación ---------- */

function Dropzone({ accept, onFile, disabled, title, hint, clickHint }: {
  accept: string; onFile: (f: File) => void; disabled?: boolean;
  title: string; hint: string; clickHint: string;
}) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function pick(file?: File) {
    if (file && !disabled) onFile(file);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-disabled={disabled}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !disabled) inputRef.current?.click();
      }}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setOver(false);
        pick(e.dataTransfer.files[0]);
      }}
      className={`flex flex-col items-center justify-center text-center gap-2 p-8 rounded-2xl border-2 border-dashed cursor-pointer transition
        ${over ? "border-blue-500 bg-blue-500/10" : "border-zinc-700 hover:border-zinc-500 bg-zinc-950/40"}
        ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
        <Inbox className="w-5 h-5 text-blue-400" />
      </div>
      <p className="text-sm font-medium text-zinc-200">{title}</p>
      <p className="text-xs text-zinc-400">{hint}</p>
      <p className="text-xs text-zinc-500">{clickHint}</p>
    </div>
  );
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="space-y-3">
      {items.map((text, i) => (
        <li key={i} className="flex gap-3 items-start text-sm text-zinc-300">
          <span className="w-6 h-6 shrink-0 rounded-full bg-zinc-900 border border-zinc-700 text-xs font-mono flex items-center justify-center text-blue-400">
            {i + 1}
          </span>
          <span className="pt-0.5">{text}</span>
        </li>
      ))}
    </ol>
  );
}

/* ---------- App ---------- */

export default function CaliberApp() {
  const [lang, setLang] = useState<Lang>("es");
  const t = dict[lang];

  const [token, setToken] = useState<string | null>(null);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<Tab>("etl");
  const [metrics, setMetrics] = useState<MetricRow[]>([]);
  const [timeseries, setTimeseries] = useState<TimeseriesRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [toast, setToast] = useState<Toast>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [question, setQuestion] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [searched, setSearched] = useState(false);
  const [docs, setDocs] = useState<IndexedDoc[]>([]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (token) fetchSummary(token);
  }, [token]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  function notify(kind: "ok" | "error", text: string) {
    setToast({ kind, text });
  }

  async function fetchSummary(jwt: string) {
    const headers = { Authorization: `Bearer ${jwt}` };
    const [sumRes, tsRes, docRes] = await Promise.all([
      fetch(`${API}/etl/summary`, { headers }),
      fetch(`${API}/etl/timeseries`, { headers }),
      fetch(`${API}/rag/documents`, { headers }),
    ]);
    if (sumRes.status === 401 || tsRes.status === 401 || docRes.status === 401) {
      handleLogout();
      return;
    }
    if (sumRes.ok) setMetrics(await sumRes.json());
    if (tsRes.ok) setTimeseries(await tsRes.json());
    if (docRes.ok) setDocs(await docRes.json());
  }

  async function handleDeleteDoc(filename: string) {
    if (!token) return;
    if (!window.confirm(fill(t.confirmDeleteDoc, filename))) return;
    const res = await fetch(`${API}/rag/documents/${encodeURIComponent(filename)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      notify("ok", `${filename} ${t.deleted}`);
      setSources([]);
      setSearched(false);
      fetchSummary(token);
    }
  }

  async function handleDeleteCategory(category: string) {
    if (!token) return;
    if (!window.confirm(fill(t.confirmDeleteCategory, category))) return;
    const res = await fetch(`${API}/etl/categories/${encodeURIComponent(category)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      notify("ok", `${category} ${t.removed}`);
      setSelectedCategory("all");
      fetchSummary(token);
    }
  }

  async function handleCategoryChange(cat: string) {
    setSelectedCategory(cat);
    if (!token) return;
    const query = cat === "all" ? "" : `?category=${encodeURIComponent(cat)}`;
    const res = await fetch(`${API}/etl/timeseries${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setTimeseries(await res.json());
  }

  async function handleAuth(e: FormEvent) {
    e.preventDefault();
    setAuthError("");
    setLoading(true);
    try {
      if (isRegister) {
        const res = await fetch(`${API}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, full_name: fullName, password }),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || t.genericError);
        }
        setIsRegister(false);
        notify("ok", t.accountCreated);
      } else {
        const res = await fetch(`${API}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ username: email, password }),
        });
        if (!res.ok) throw new Error(t.invalidCredentials);
        const data = await res.json();
        localStorage.setItem(TOKEN_KEY, data.access_token);
        setToken(data.access_token);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : t.genericError);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event("caliber:logout"));
    setToken(null);
    setMetrics([]);
    setTimeseries([]);
    setSelectedCategory("all");
    setSources([]);
    setSearched(false);
    setDocs([]);
  }

  async function handleUpload(file: File, endpoint: "/etl/upload" | "/rag/upload") {
    if (!token) return;
    setLoading(true);
    setToast(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || t.genericError);
      if (endpoint === "/etl/upload") {
        notify("ok", `${data.filename} ${t.uploadOk}: ${data.rows_loaded} ${t.rowsLoaded} (${data.rows_discarded} ${t.rowsDiscarded})`);
        setSelectedCategory("all");
      } else {
        notify("ok", `${data.filename} ${t.uploadOk}: ${data.chunks_indexed} ${t.chunksIndexed}`);
      }
      fetchSummary(token);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : t.genericError);
    } finally {
      setLoading(false);
    }
  }

  async function handleRagQuery(e?: FormEvent, presetQuestion?: string) {
    e?.preventDefault();
    const q = (presetQuestion ?? question).trim();
    if (!q || !token) return;
    setQuestion(q);
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`${API}/rag/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question: q, top_k: 3 }),
      });
      const data = await res.json();
      setSources(data.sources || []);
    } catch {
      notify("error", t.genericError);
    } finally {
      setLoading(false);
    }
  }

  const totalRevenue = metrics.reduce((acc, m) => acc + m.revenue, 0);
  const totalProfit = metrics.reduce((acc, m) => acc + m.profit, 0);
  const totalUnits = metrics.reduce((acc, m) => acc + m.units_sold, 0);
  const netMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  /* ----- Pantalla de acceso ----- */
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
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
          <div className="flex items-center gap-3">
            <Logo size={40} />
            <h1 className="text-2xl font-bold tracking-tight">CALIBER</h1>
          </div>
          <p className="text-sm text-zinc-400 mt-3">{t.authTagline}</p>

          <form onSubmit={handleAuth} className="mt-7 space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="fullName" className="text-xs text-zinc-400 block mb-1.5">{t.fullName}</label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-blue-500 focus:outline-none text-sm"
                />
              </div>
            )}
            <div>
              <label htmlFor="email" className="text-xs text-zinc-400 block mb-1.5">{t.email}</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-blue-500 focus:outline-none text-sm"
              />
            </div>
            <div>
              <label htmlFor="password" className="text-xs text-zinc-400 block mb-1.5">{t.password}</label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 focus:border-blue-500 focus:outline-none text-sm"
              />
            </div>

            {authError && <p className="text-xs text-red-400">{authError}</p>}
            {toast && (
              <p className={`text-xs ${toast.kind === "ok" ? "text-emerald-400" : "text-red-400"}`}>{toast.text}</p>
            )}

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
            {isRegister ? t.haveAccount : t.noAccount}
          </button>
        </div>
      </div>
    );
  }

  /* ----- Aplicación ----- */
  const paletteCommands: Command[] = [
    { id: "etl", label: t.cmdMetrics, icon: <Database className="w-4 h-4 text-blue-400" />, run: () => { setTab("etl"); setToast(null); } },
    { id: "rag", label: t.cmdDocs, icon: <Sparkles className="w-4 h-4 text-cyan-400" />, run: () => { setTab("rag"); setToast(null); } },
    { id: "ask", label: t.cmdAsk, icon: <Search className="w-4 h-4 text-cyan-400" />, run: () => { setTab("rag"); setTimeout(() => document.querySelector<HTMLInputElement>('input[aria-label="' + t.askPlaceholder + '"]')?.focus(), 50); } },
    { id: "lang", label: t.cmdLang, icon: <Globe className="w-4 h-4 text-blue-400" />, run: () => setLang(lang === "es" ? "en" : "es") },
    { id: "logout", label: t.cmdLogout, icon: <LogOut className="w-4 h-4 text-zinc-400" />, run: handleLogout },
  ];

  const hasMetrics = metrics.length > 0;
  const hasDocs = docs.length > 0;

  return (
    <AppShell
        tab={tab}
        onTab={(id) => { setTab(id); setToast(null); }}
        lang={lang}
        onLang={() => setLang(lang === "es" ? "en" : "es")}
        labels={{ metrics: t.tabDashboard, documents: t.tabRag, logout: t.logout }}
        onLogout={handleLogout}
        onSearch={() => setPaletteOpen(true)}
        searchLabel={t.cmdSearch}
      >
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          placeholder={t.cmdPlaceholder}
          emptyLabel={t.cmdEmpty}
          commands={paletteCommands}
        />
        <div className="space-y-6">
        {/* Encabezado de sección */}
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            {tab === "etl" ? t.dashTitle : t.ragTitle}
          </h2>
          <p className="text-sm text-zinc-400 mt-1">{tab === "etl" ? t.dashSub : t.ragSub}</p>
        </div>

        {toast && (
          <div
            role="status"
            className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-xs font-mono ${
              toast.kind === "ok"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {toast.kind === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            {toast.text}
          </div>
        )}

        {/* ===== MÉTRICAS ===== */}
        {tab === "etl" && (
          <div className="space-y-6">
            {!hasMetrics ? (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <div className="lg:col-span-3">
                  <Dropzone
                    accept=".csv,.xlsx,.xls"
                    disabled={loading}
                    onFile={(f) => handleUpload(f, "/etl/upload")}
                    title={t.dropCsvTitle}
                    hint={t.dropCsvHint}
                    clickHint={t.dropClick}
                  />
                </div>
                <div className="lg:col-span-2 p-6 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-5">{t.stepsTitle}</h3>
                  <Steps items={[t.step1, t.step2, t.step3]} />
                </div>
              </div>
            ) : (
              <>
                <div className="flex justify-end">
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium transition shadow-lg shadow-blue-600/20">
                    <Upload className="w-4 h-4" />
                    {loading ? t.processing : t.uploadCsv}
                    <input
                      type="file"
                      className="hidden"
                      accept=".csv,.xlsx,.xls"
                      disabled={loading}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUpload(f, "/etl/upload");
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard label={t.totalRevenue} target={totalRevenue} format={money} color="#3b82f6" icon={<DollarSign className="w-4 h-4 text-blue-400" />} series={timeseries.map((r) => r.revenue)} />
                  <StatCard label={t.totalProfit} target={totalProfit} format={money} color="#10b981" valueClass="text-emerald-400" icon={<TrendingUp className="w-4 h-4 text-emerald-400" />} series={timeseries.map((r) => r.profit)} />
                  <StatCard label={t.margin} target={netMargin} format={(n) => `${n.toFixed(1)}%`} color="#f59e0b" icon={<Percent className="w-4 h-4 text-amber-400" />} series={timeseries.map((r) => (r.revenue > 0 ? (r.profit / r.revenue) * 100 : 0))} />
                  <StatCard label={t.unitsSold} target={totalUnits} format={(n) => Math.round(n).toLocaleString("en-US")} color="#06b6d4" icon={<Package className="w-4 h-4 text-cyan-400" />} series={timeseries.map((r) => r.units_sold)} />
                </div>
                <p className="text-xs text-zinc-500 font-mono -mt-3">{t.grossVsNet}</p>

                <Insights metrics={metrics} lang={lang} />

                <MetricsCharts metrics={metrics} lang={lang} />

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-zinc-400 mr-1">{t.filterLabel}:</span>
                    {["all", ...metrics.map((m) => m.category)].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => handleCategoryChange(cat)}
                        aria-pressed={selectedCategory === cat}
                        className={`px-3 py-1 rounded-full text-xs font-mono border transition ${
                          selectedCategory === cat
                            ? "bg-blue-600 border-blue-500 text-white"
                            : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                        }`}
                      >
                        {cat === "all" ? t.all : cat}
                      </button>
                    ))}
                  </div>
                  <TimeseriesChart data={timeseries} lang={lang} />
                </div>

                <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 overflow-hidden">
                  <h3 className="px-6 pt-5 pb-3 text-xs font-mono uppercase tracking-wider text-zinc-400">
                    {t.tableTitle}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-zinc-800 text-xs font-mono uppercase text-zinc-400 bg-zinc-900/40">
                        <tr>
                          <th className="px-6 py-3">{t.category}</th>
                          <th className="px-6 py-3 text-right">{t.revenue}</th>
                          <th className="px-6 py-3 text-right">{t.cost}</th>
                          <th className="px-6 py-3 text-right">{t.profit}</th>
                          <th className="px-6 py-3 text-right">{t.margin}</th>
                          <th className="px-6 py-3 text-right">{t.units}</th>
                          <th className="px-6 py-3 text-right"><span className="sr-only">{t.action}</span></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60 font-mono">
                        {metrics.map((m) => {
                          const rowMargin = m.revenue > 0 ? (m.profit / m.revenue) * 100 : 0;
                          return (
                            <tr key={m.category} className="hover:bg-zinc-900/40 transition">
                              <td className="px-6 py-4 font-sans font-medium text-zinc-200">{m.category}</td>
                              <td className="px-6 py-4 text-right">{money(m.revenue)}</td>
                              <td className="px-6 py-4 text-right text-zinc-400">{money(m.cost)}</td>
                              <td className="px-6 py-4 text-right text-emerald-400">{money(m.profit)}</td>
                              <td className="px-6 py-4 text-right text-amber-400">{rowMargin.toFixed(1)}%</td>
                              <td className="px-6 py-4 text-right">{m.units_sold}</td>
                              <td className="px-6 py-4 text-right">
                                <button
                                  onClick={() => handleDeleteCategory(m.category)}
                                  className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition"
                                  title={t.deleteCategory}
                                  aria-label={t.deleteCategory}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ===== DOCUMENTOS / RAG ===== */}
        {tab === "rag" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Columna izquierda: biblioteca */}
            <aside className="space-y-4">
              <div className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60">
                <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-4">
                  {t.docsIndexed} {hasDocs && <span className="text-zinc-600">({docs.length})</span>}
                </h3>
                {hasDocs ? (
                  <ul className="space-y-2">
                    {docs.map((d) => (
                      <li
                        key={d.filename}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/60"
                      >
                        <div className="flex items-center gap-2 min-w-0 text-xs font-mono text-zinc-200">
                          <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span className="truncate">{d.filename}</span>
                          <span className="text-zinc-500 shrink-0">· {d.chunks} {t.chunks}</span>
                        </div>
                        <button
                          onClick={() => handleDeleteDoc(d.filename)}
                          className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition shrink-0"
                          title={t.deleteDoc}
                          aria-label={t.deleteDoc}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-zinc-500 mb-4">{t.noDocs}</p>
                )}
              </div>

              <Dropzone
                accept=".pdf,.txt"
                disabled={loading}
                onFile={(f) => handleUpload(f, "/rag/upload")}
                title={t.dropDocTitle}
                hint={t.dropDocHint}
                clickHint={t.dropClick}
              />
            </aside>

            {/* Columna derecha: preguntas y respuestas */}
            <section className="lg:col-span-2 space-y-5">
              <form onSubmit={(e) => handleRagQuery(e)} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder={t.askPlaceholder}
                    disabled={!hasDocs}
                    aria-label={t.askPlaceholder}
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-cyan-500 focus:outline-none text-sm disabled:opacity-50"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !hasDocs || !question.trim()}
                  className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-sm font-medium transition disabled:opacity-40"
                >
                  {t.askBtn}
                </button>
              </form>

              {!hasDocs && (
                <p className="text-xs text-zinc-500 flex items-center gap-2">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> {t.askFirst}
                </p>
              )}

              {hasDocs && !searched && (
                <div className="p-5 rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/40">
                  <p className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-3">{t.examplesTitle}</p>
                  <div className="flex flex-wrap gap-2">
                    {t.examples.map((ex) => (
                      <button
                        key={ex}
                        onClick={() => handleRagQuery(undefined, ex)}
                        className="px-3 py-1.5 rounded-full text-xs bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-cyan-500/50 hover:text-cyan-300 transition"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loading && searched && (
                <p className="text-xs font-mono text-zinc-400 animate-pulse">{t.searching}</p>
              )}

              {searched && !loading && sources.length === 0 && (
                <p className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 text-sm text-zinc-400 text-center">
                  {t.noResults}
                </p>
              )}

              {sources.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-zinc-400">{t.sources}</h3>
                  {sources.map((s, idx) => (
                    <article
                      key={idx}
                      className="p-5 rounded-2xl border border-zinc-800/80 bg-zinc-950/60 hover:border-cyan-500/40 transition"
                    >
                      <header className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 min-w-0">
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{s.filename}</span>
                          <span className="text-zinc-600">•</span>
                          <span className="text-zinc-400 shrink-0">{t.page} {s.page}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-emerald-400">
                          {t.relevance}: {(s.score * 100).toFixed(0)}%
                        </span>
                      </header>
                      <p className="text-sm text-zinc-300 leading-relaxed">{s.excerpt}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
        </div>
      </AppShell>
  );
}
