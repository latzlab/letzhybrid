import { apagar, enderecoDeLeitura, lerDoDisco, urlValida, usaDisco } from "@/lib/armazenamento";
import { atletaDaRequisicao } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

type Contexto = { params: Promise<{ id: string }> };

export async function GET(pedido: Request, { params }: Contexto) {
  const { id } = await params;
  const busca = new URL(pedido.url).searchParams;
  if (!urlValida(id, busca.get("ate") ?? "", busca.get("selo") ?? "")) return erro("Endereço vencido.", 403);
  const [a] = await sql`select nome, tipo, chave from arquivos where id::text = ${id} and situacao = 'pronto'`;
  if (!a) return erro("Arquivo não encontrado.", 404);
  // Só imagem e vídeo abrem na tela; o resto sempre baixa.
  const abre = /^(image|video)\//.test(a.tipo) && !busca.has("baixar");
  const disposicao = `${abre ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(a.nome)}`;
  if (!usaDisco)
    return new Response(null, {
      status: 302,
      headers: { location: await enderecoDeLeitura(a.chave, disposicao, a.tipo), "cache-control": "private, max-age=3000" },
    });
  return lerDoDisco(a.chave, pedido, {
    "content-type": a.tipo,
    "content-disposition": disposicao,
    "cache-control": "private, max-age=3000",
  });
}

export async function DELETE(pedido: Request, { params }: Contexto) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  const { id } = await params;
  const [a] = await sql`delete from arquivos where id::text = ${id} and atleta_id = ${atleta.id} returning chave`;
  if (!a) return erro("Arquivo não encontrado.", 404);
  await apagar(a.chave);
  return new Response(null, { status: 204 });
}
