import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Simbolo } from "@/componentes/Marca";
import { digitos, limparInstagram, nomeSimples } from "@/lib/cadastro";
import { verRespostas } from "@/lib/equipe";
import { dentroDoPainel } from "@/lib/painel";
import { Moldura } from "./Moldura";
import "./painel.css";

export const metadata: Metadata = { title: "Painel do time" };

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  if (!(await dentroDoPainel()))
    return (
      <div className="painel">
        <header className="painel-topo">
          <Simbolo />
          <Link href="/painel" className="rotulo" style={{ textDecoration: "none" }}>LETZ Hybrid Club</Link>
        </header>
        {children}
      </div>
    );
  const time = await verRespostas();
  const quantos = (s: string) => time.filter((m) => m.a.situacao === s).length;
  return (
    <Moldura
      recolhido={(await cookies()).get("lhc_menu")?.value === "recolhido"}
      contagem={{
        todos: time.length, convidado: quantos("convidado"), preenchendo: quantos("preenchendo"), enviado: quantos("enviado"), pausado: quantos("pausado"),
        revisar: time.filter((m) => m.a.situacao === "enviado" && m.a.revisado !== "sim").length,
      }}
      atletas={time.map(({ a, d }) => {
        const insta = limparInstagram(d.instagram);
        return {
          id: a.id, nome: a.nome, foto: a.foto, situacao: a.situacao,
          detalhe: [d.apelido, insta && `@${insta}`, d.cidade].filter(Boolean).join(" · "),
          texto: nomeSimples([a.nome, a.convite, d.apelido, d.email, insta, d.cidade].join(" ")),
          telefone: `${digitos(d.telefone)} ${a.whatsapp ?? ""}`,
        };
      })}
    >
      {children}
    </Moldura>
  );
}
