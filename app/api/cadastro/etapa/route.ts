import { atletaDaRequisicao } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

/** O formulário avisa em que etapa o atleta está, para a equipe acompanhar. 0 é a abertura. */
export async function POST(pedido: Request) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  const etapa = Number((await pedido.json().catch(() => null))?.etapa);
  if (!Number.isInteger(etapa) || etapa < 0 || etapa > 8) return erro("Etapa inválida.");
  if (!atleta.equipe) await sql`update atletas set etapa_atual = ${etapa}, visto_em = now() where id = ${atleta.id}`;
  return new Response(null, { status: 204 });
}
