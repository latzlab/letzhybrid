import { atletaDaRequisicao } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { conferir, CONSENTIMENTO_VERSAO, converter, Rascunho, TEXTO_DADOS, TEXTO_IMAGEM } from "@/lib/cadastro";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

/** Confere tudo de novo no servidor e grava as colunas e as listas de uma vez só. */
export async function POST(pedido: Request) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  const lido = Rascunho.safeParse(await pedido.json().catch(() => null));
  if (!lido.success) return erro("Algum campo passou do tamanho permitido.");

  const id = atleta.id;
  const [foto] = await sql`
    select 1 from arquivos where atleta_id = ${id} and categoria = 'perfil' and situacao = 'pronto' limit 1`;
  if (conferir(lido.data, Boolean(foto)).some((e) => Object.keys(e).length))
    return erro("Ainda há campos para conferir.", 422);

  const c = converter(lido.data);
  const colunas = Object.keys(c.atleta);
  const [gravado] = await sql.transacao([
    {
      text: `update atletas set ${colunas.map((nome, i) => `${nome} = $${i + 3}`).join(", ")},
         rascunho = $2::jsonb, situacao = 'enviado', enviado_em = now(), atualizado_em = now()
       where id = $1 returning enviado_em`,
      values: [id, JSON.stringify(lido.data), ...Object.values(c.atleta)],
    },
    sql.pedido`delete from provas where atleta_id = ${id}`,
    sql.pedido`delete from recordes where atleta_id = ${id}`,
    sql.pedido`delete from parceiros where atleta_id = ${id}`,
    sql.pedido`insert into provas (atleta_id, situacao, evento, modalidade, categoria, data, cidade, parceiro,
          tempo_segundos, posicao_geral, posicao_idade, resultado_link)
        select ${id}, p.* from jsonb_to_recordset(${JSON.stringify(c.provas)}::jsonb) as p(situacao text, evento text,
          modalidade text, categoria text, data date, cidade text, parceiro text, tempo_segundos int,
          posicao_geral int, posicao_idade int, resultado_link text)`,
    sql.pedido`insert into recordes (atleta_id, chave, segundos, quilos)
        select ${id}, r.* from jsonb_to_recordset(${JSON.stringify(c.recordes)}::jsonb)
          as r(chave text, segundos int, quilos numeric)`,
    sql.pedido`insert into parceiros (atleta_id, marca, segmento, vigencia, exclusivo)
        select ${id}, p.* from jsonb_to_recordset(${JSON.stringify(c.parceiros)}::jsonb)
          as p(marca text, segmento text, vigencia text, exclusivo text)`,
    sql.pedido`insert into consentimentos (atleta_id, tipo, aceito, versao, texto) values
          (${id}, 'dados', true, ${CONSENTIMENTO_VERSAO}, ${TEXTO_DADOS}),
          (${id}, 'imagem', ${c.atleta.autoriza_imagem}, ${CONSENTIMENTO_VERSAO}, ${TEXTO_IMAGEM})`,
  ]);
  return Response.json({ enviado: gravado[0].enviado_em });
}
