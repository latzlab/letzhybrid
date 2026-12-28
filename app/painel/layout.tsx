import type { Metadata } from "next";
import Link from "next/link";
import { Simbolo } from "@/componentes/Marca";
import { dentroDoPainel } from "@/lib/painel";
import { acaoSair } from "./acoes";

export const metadata: Metadata = { title: "Painel do time" };

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  return (
    <div className="painel">
      <header className="painel-topo">
        <Simbolo />
        <Link href="/painel" className="rotulo" style={{ textDecoration: "none" }}>LETZ Hybrid Club</Link>
        {(await dentroDoPainel()) && (
          <form action={acaoSair}><button className="texto-botao">Sair</button></form>
        )}
      </header>
      {children}
    </div>
  );
}
