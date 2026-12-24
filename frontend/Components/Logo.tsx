"use client";

import { useState } from "react";
import { Activity } from "lucide-react";

interface Props {
  size?: number;
  className?: string;
}

// Usa /media/logo.png si existe; si no, muestra el ícono de respaldo.
export default function Logo({ size = 36, className = "" }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20 ${className}`}
      >
        <Activity className="w-1/2 h-1/2 text-zinc-950" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/media/logo.png"
      alt="Caliber"
      width={size}
      height={size}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`object-contain ${className}`}
    />
  );
}
