import { Suspense } from "react";
import { mensagemPara, verTime } from "@/lib/equipe";
import { exigirPainel } from "@/lib/painel";
import { Atualizar, BotaoAtualizar, Convidar } from "./controles";
import { Lista } from "./Lista";

export default async function Painel() {
  await exigirPainel();
  const time = await verTime();
  const online = time.filter((a) => a.online).length;
  const hora = new Intl.DateTimeFormat("pt-BR", { timeStyle: "medium", timeZone: "America/Sao_Paulo" }).format(new Date());
  return (
    <main>
      <Atualizar />
      <div className="painel-cab">
        <div>
          <h1 className="titulo">Time</h1>
          <p className="mono">{time.length} atletas · {online} com a página aberta agora</p>
          <p className="dica">Atualizado às {hora}</p>
        </div>
        <div className="painel-botoes">
          <BotaoAtualizar />
          <a className="botao contorno" href="/painel/planilha">Baixar planilha</a>
        </div>
      </div>
      <Suspense>
        <Lista time={time.map((a) => ({ ...a, mensagem: mensagemPara(a) }))} />
      </Suspense>
      <Convidar />
    </main>
  );
}
