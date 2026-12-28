import { randomUUID } from "node:crypto";
import { z } from "zod";
import { enderecoDeEnvio } from "@/lib/armazenamento";
import { atletaDaRequisicao } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { extensao, recusaArquivo, TIPOS } from "@/lib/cadastro";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

const Pedido = z.object({
  categoria: z.enum(["perfil", "foto", "video", "outro"]),
  nome: z.string().min(1).max(200),
  tamanho: z.number().int(),
});

/** Reserva o arquivo e devolve o endereço para onde o navegador manda o conteúdo. */
export async function POST(pedido: Request) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  const lido = Pedido.safeParse(await pedido.json().catch(() => null));
  if (!lido.success) return erro("Não deu para ler este arquivo.");
  const { categoria, nome, tamanho } = lido.data;

  // Envios em andamento também contam, para o limite valer com vários ao mesmo tempo.
  const [{ total }] = await sql`
    select count(*)::int as total from arquivos where atleta_id = ${atleta.id} and categoria = ${categoria}
      and (situacao = 'pronto' or criado_em > now() - interval '3 hours')`;
  const recusa = recusaArquivo(categoria, nome, tamanho, total);
  if (recusa) return erro(recusa);

  const id = randomUUID();
  const ext = extensao(nome);
  const tipo = TIPOS[ext] ?? "application/octet-stream";
  const chave = `atletas/${atleta.id}/${id}.${ext}`;
  await sql`insert into arquivos (id, atleta_id, categoria, nome, tipo, tamanho, chave)
    values (${id}, ${atleta.id}, ${categoria}, ${nome}, ${tipo}, ${tamanho}, ${chave})`;
  return Response.json({ id, tipo, enviarPara: await enderecoDeEnvio(chave) });
}
