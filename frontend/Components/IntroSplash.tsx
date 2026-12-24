"use client";

import { ReactNode, useEffect, useState } from "react";
import { Volume2, VolumeX, SkipForward } from "lucide-react";

const SEEN_KEY = "caliber_intro_seen";
const TOKEN_KEY = "caliber_token";
export const LOGOUT_EVENT = "caliber:logout";
const MAX_MS = 12000; // seguridad: nunca bloquear más de 12 s

type Phase = "idle" | "show" | "fade" | "done";

export default function IntroSplash({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasSession = !!localStorage.getItem(TOKEN_KEY);
    const seen = sessionStorage.getItem(SEEN_KEY) === "1";
    // Con sesión activa se omite; sin sesión se muestra una vez por pestaña.
    setPhase(reduce || hasSession || seen ? "done" : "show");
  }, []);

  // Al cerrar sesión, el intro vuelve a mostrarse
  useEffect(() => {
    function onLogout() {
      sessionStorage.removeItem(SEEN_KEY);
      setPhase("show");
    }
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, []);

  useEffect(() => {
    if (phase !== "show") return;
    const id = setTimeout(finish, MAX_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function finish() {
    sessionStorage.setItem(SEEN_KEY, "1");
    setPhase("fade");
    setTimeout(() => setPhase("done"), 700);
  }

  // Bloquear el scroll mientras el intro está activo
  useEffect(() => {
    const active = phase === "show" || phase === "fade";
    document.body.style.overflow = active ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [phase]);

  return (
    <>
      {(phase === "show" || phase === "fade") && (
        <div
          className={`fixed inset-0 z-[100] bg-black flex items-center justify-center transition-opacity duration-700 ${
            phase === "fade" ? "opacity-0" : "opacity-100"
          }`}
          role="dialog"
          aria-label="Intro"
        >
          <video
            src="/media/intro.mp4"
            autoPlay
            muted={muted}
            playsInline
            onEnded={finish}
            onError={finish}
            className="w-full h-full object-cover"
          />

          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/60 via-transparent to-black/30" />

          <div className="absolute bottom-6 right-6 flex items-center gap-2">
            <button
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Activar sonido" : "Silenciar"}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 bg-black/40 backdrop-blur text-xs font-mono text-white hover:border-white/50 transition"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {muted ? "Sonido off" : "Sonido on"}
            </button>
            <button
              onClick={finish}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 bg-black/40 backdrop-blur text-xs font-mono text-white hover:border-white/50 transition"
            >
              Saltar <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
