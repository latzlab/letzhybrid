import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { acaoRevisar } from "@/app/painel/acoes";
import { Cadastro } from "@/componentes/Cadastro";
import { arquivosDoAtleta, atletaPorId, convitePelaEquipe, dadosDoAtleta } from "@/lib/atleta";
import { exigirPainel } from "@/lib/painel";

export const metadata: Metadata = { title: "Editar cadastro" };

/** O mesmo formulário do atleta, aberto pela equipe com a sessão do painel. */
export default async function Revisar({ params }: { params: Promise<{ id: string }> }) {
  await exigirPainel();
  const atleta = await atletaPorId((await params).id);
  if (!atleta) notFound();
  const dados = dadosDoAtleta(atleta);
  return (
    <Cadastro
      convite={convitePelaEquipe(atleta.id)}
      equipe={{ ficha: `/painel/${atleta.id}`, concluir: acaoRevisar.bind(null, atleta.id, true) }}
      primeiroNome={atleta.nome_convite.split(" ")[0]}
      nome={dados.nome || atleta.nome_convite}
      temSenha={atleta.tem_senha}
      situacao={atleta.situacao}
      enviadoEm={atleta.enviado_em ? new Date(atleta.enviado_em).toISOString() : null}
      mudouDepois={Boolean(atleta.enviado_em && new Date(atleta.atualizado_em) > new Date(atleta.enviado_em))}
      dadosIniciais={dados}
      arquivosIniciais={await arquivosDoAtleta(atleta.id)}
    />
  );
}
