import { atletaDaRequisicao } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { Rascunho } from "@/lib/cadastro";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

/** Salva o rascunho a cada pausa na digitação. */
export async function PUT(pedido: Request) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  const dados = Rascunho.safeParse(await pedido.json().catch(() => null));
  if (!dados.success) return erro("Algum campo passou do tamanho permitido.");
  await sql`
    update atletas set rascunho = ${JSON.stringify(dados.data)}::jsonb, atualizado_em = now(),
      situacao = case when situacao = 'convidado' then 'preenchendo' else situacao end
    where id = ${atleta.id}`;
  return Response.json({ salvo: new Date().toISOString() });
}
