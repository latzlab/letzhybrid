import type { ReactNode } from "react";
import { BotaoAtualizar } from "./controles";

/** Título da página, a hora dos dados e o botão Atualizar. Igual em todas as páginas do painel. */
export function Cabecalho({ titulo, texto, children }: { titulo: string; texto?: ReactNode; children?: ReactNode }) {
  const hora = new Intl.DateTimeFormat("pt-BR", { timeStyle: "medium", timeZone: "America/Sao_Paulo" }).format(new Date());
  return (
    <div className="painel-cab">
      <div>
        <h1 className="titulo">{titulo}</h1>
        {texto && <p>{texto}</p>}
        <p className="dica">Atualizado às {hora}</p>
      </div>
      <div className="painel-botoes">
        {children}
        <BotaoAtualizar />
      </div>
    </div>
  );
}
