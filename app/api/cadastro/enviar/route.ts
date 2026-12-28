import { atletaDaRequisicao, dadosDoAtleta } from "@/lib/atleta";
import { Rascunho } from "@/lib/cadastro";
import { gravarColunas } from "@/lib/gravar";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

/** Envio do atleta. Com { usarSalvo: true }, vale o que está salvo, que já inclui ajustes da equipe. */
export async function POST(pedido: Request) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  if (atleta.equipe) return erro("Só o atleta envia o cadastro, porque o envio registra as autorizações dele.", 403);
  const corpo = await pedido.json().catch(() => null);
  const lido = Rascunho.safeParse(corpo?.usarSalvo === true ? dadosDoAtleta(atleta) : corpo);
  if (!lido.success) return erro("Algum campo passou do tamanho permitido.");
  const enviado = await gravarColunas(atleta.id, lido.data, true);
  return enviado ? Response.json({ enviado }) : erro("Ainda há campos para conferir.", 422);
}
