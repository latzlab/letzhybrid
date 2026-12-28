import type { Metadata, Viewport } from "next";
import { Archivo, Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// O brandbook pede Archivo 900 com largura 125%, mono para números e PP Neue Montreal no texto.
// Inter Tight é a substituta indicada no próprio brandbook enquanto não há os arquivos da PP Neue Montreal.
const titulo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-titulo" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--f-mono" });
const texto = Inter_Tight({ subsets: ["latin"], variable: "--f-texto" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3295"),
  title: { default: "LETZ Hybrid Club", template: "%s · LETZ Hybrid Club" },
  description: "Cadastro do time.",
  robots: { index: false, follow: false },
  icons: { icon: "/marca/simbolo.svg" },
  openGraph: { title: "LETZ Hybrid Club", description: "Cadastro do time.", images: ["/marca/link.png"], locale: "pt_BR" },
};
export const viewport: Viewport = { themeColor: "#0A0A0B", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${mono.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
