import { atletaDaRequisicao, dadosDoAtleta } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { Rascunho } from "@/lib/cadastro";
import { gravarColunas } from "@/lib/gravar";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

/**
 * Salva a cada pausa na digitação. Só os campos que vieram são trocados: atleta e equipe
 * podem estar com o mesmo cadastro aberto sem um apagar o que o outro escreveu.
 */
export async function PUT(pedido: Request) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  const corpo = await pedido.json().catch(() => null);
  const lido = Rascunho.safeParse(corpo);
  if (!lido.success) return erro("Algum campo passou do tamanho permitido.");
  const parte = Object.fromEntries(Object.entries(lido.data).filter(([campo]) => campo in corpo));
  // Autorização é do atleta: a equipe nunca marca por ele.
  if (atleta.equipe) for (const campo of ["autorizaDados", "autorizaImagem"]) delete parte[campo];
  // Quem ainda não começou tem nome e WhatsApp sugeridos pelo convite, que ainda não estão no rascunho.
  const base = atleta.situacao === "convidado" ? { ...dadosDoAtleta(atleta), ...parte } : parte;
  const [salvo] = await sql`
    update atletas set rascunho = rascunho || ${JSON.stringify(base)}::jsonb,
      atualizado_em = case when ${atleta.equipe} then atualizado_em else now() end,
      visto_em = case when ${atleta.equipe} then visto_em else now() end,
      editado_equipe_em = case when ${atleta.equipe} then now() else editado_equipe_em end,
      situacao = case when situacao = 'convidado' and not ${atleta.equipe} then 'preenchendo' else situacao end
    where id = ${atleta.id} returning rascunho, situacao`;
  // Cadastro já enviado e corrigido pela equipe: as colunas acompanham.
  if (salvo && atleta.equipe && salvo.situacao === "enviado") await gravarColunas(atleta.id, Rascunho.parse(salvo.rascunho), false);
  return Response.json({ salvo: new Date().toISOString() });
}
