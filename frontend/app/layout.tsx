import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import IntroSplash from "../Components/IntroSplash";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Caliber · Inteligencia operativa",
  description: "Métricas de ventas y consultas RAG sobre tus documentos",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#09090B] text-zinc-100">
        <IntroSplash>{children}</IntroSplash>
      </body>
    </html>
  );
}
