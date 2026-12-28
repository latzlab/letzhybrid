import { gravarNoDisco, usaDisco } from "@/lib/armazenamento";
import { atletaDaRequisicao } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

/** Só para uso local. Com bucket configurado, o navegador envia direto para ele. */
export async function PUT(pedido: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!usaDisco) return erro("Não disponível.", 404);
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  const { id } = await params;
  const [arquivo] = await sql`
    select chave, tamanho from arquivos where id::text = ${id} and atleta_id = ${atleta.id} and situacao = 'pendente'`;
  if (!arquivo || !pedido.body) return erro("Envio não encontrado.", 404);
  try {
    await gravarNoDisco(arquivo.chave, pedido.body, Number(arquivo.tamanho));
  } catch {
    return erro("O envio foi interrompido. Tente de novo.");
  }
  return new Response(null, { status: 204 });
}
