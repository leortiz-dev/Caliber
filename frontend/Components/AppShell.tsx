"use client";

import { ReactNode } from "react";
import { Database, Sparkles, Globe, LogOut } from "lucide-react";
import { Lang } from "../lib/i18n";
import Logo from "./Logo";

type Tab = "etl" | "rag";

interface Props {
  children: ReactNode;
  tab: Tab;
  onTab: (tab: Tab) => void;
  lang: Lang;
  onLang: () => void;
  labels: { metrics: string; documents: string; logout: string };
  onLogout: () => void;
  onSearch: () => void;
  searchLabel: string;
}

export default function AppShell({ children, tab, onTab, lang, onLang, labels, onLogout, onSearch, searchLabel }: Props) {
  const items = [
    { id: "etl" as const, label: labels.metrics, icon: Database, color: "text-blue-400" },
    { id: "rag" as const, label: labels.documents, icon: Sparkles, color: "text-cyan-400" },
  ];

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 lg:flex">
      {/* Fondo decorativo */}
      <div className="pointer-events-none fixed inset-0 -z-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px]" />
      <div className="pointer-events-none fixed -top-48 left-1/3 w-[32rem] h-[32rem] rounded-full bg-blue-600/10 blur-[140px]" />

      {/* Barra lateral (escritorio) */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 border-r border-zinc-800/80 bg-zinc-950/80 backdrop-blur-xl p-5 z-30">
        <div className="flex items-center gap-3 px-2 py-2">
          <Logo size={36} />
          <div>
            <p className="font-bold tracking-tight leading-none">CALIBER</p>
            <p className="text-[10px] font-mono text-zinc-500 mt-1">OPERATIONS INTEL</p>
          </div>
        </div>

        <button
          onClick={onSearch}
          className="mt-6 w-full flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:border-zinc-600 text-xs text-zinc-400 transition"
        >
          <span>{searchLabel}</span>
          <kbd className="font-mono text-[10px] border border-zinc-700 rounded px-1.5 py-0.5">Ctrl K</kbd>
        </button>

        <nav className="mt-6 space-y-1">
          {items.map((item) => {
            const active = tab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onTab(item.id)}
                aria-current={active ? "page" : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition relative ${
                  active
                    ? "bg-zinc-900 text-white border border-zinc-800"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50 border border-transparent"
                }`}
              >
                {active && <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-blue-500" />}
                <Icon className={`w-4 h-4 ${item.color}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2">
          <button
            onClick={onLang}
            aria-label="Change language"
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:border-zinc-600 text-xs font-mono transition"
          >
            <span className="flex items-center gap-2"><Globe className="w-3.5 h-3.5 text-blue-400" /> Idioma</span>
            <span className="text-zinc-400">{lang.toUpperCase()}</span>
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/50 transition"
          >
            <LogOut className="w-3.5 h-3.5" /> {labels.logout}
          </button>
        </div>
      </aside>

      {/* Barra superior (móvil) */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo size={28} />
            <span className="font-bold tracking-tight text-sm">CALIBER</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onLang} className="px-2.5 py-1 rounded-lg border border-zinc-800 text-xs font-mono">
              {lang.toUpperCase()}
            </button>
            <button onClick={onLogout} aria-label={labels.logout} className="p-1.5 rounded-lg border border-zinc-800 text-zinc-400">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex gap-1 px-3 pb-2">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onTab(item.id)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition ${
                tab === item.id ? "bg-zinc-800 text-white" : "text-zinc-400"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="relative flex-1 lg:ml-64 min-w-0">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">{children}</div>
      </main>
    </div>
  );
}
