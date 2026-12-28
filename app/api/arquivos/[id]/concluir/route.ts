import { apagar, tamanhoGravado, urlArquivo } from "@/lib/armazenamento";
import { atletaDaRequisicao } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

/** Confere se o arquivo chegou inteiro. Uma foto de perfil nova substitui a anterior. */
export async function POST(pedido: Request, { params }: { params: Promise<{ id: string }> }) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  const { id } = await params;
  const [arquivo] = await sql`
    select id, categoria, nome, tipo, tamanho, chave from arquivos where id::text = ${id} and atleta_id = ${atleta.id}`;
  if (!arquivo) return erro("Envio não encontrado.", 404);
  if ((await tamanhoGravado(arquivo.chave)) !== Number(arquivo.tamanho)) {
    await apagar(arquivo.chave);
    await sql`delete from arquivos where id = ${arquivo.id}`;
    return erro("O arquivo não chegou inteiro. Tente de novo.");
  }
  await sql`update arquivos set situacao = 'pronto' where id = ${arquivo.id}`;
  if (arquivo.categoria === "perfil") {
    const antigas = await sql`
      delete from arquivos where atleta_id = ${atleta.id} and categoria = 'perfil' and id <> ${arquivo.id} returning chave`;
    await Promise.allSettled(antigas.map((a) => apagar(a.chave)));
  }
  const { chave: _, ...publico } = arquivo;
  return Response.json({ ...publico, tamanho: Number(arquivo.tamanho), url: urlArquivo(arquivo.id) });
}
