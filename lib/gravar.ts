import "server-only";
import { sql } from "./banco";
import { conferir, CONSENTIMENTO_VERSAO, converter, TEXTO_DADOS, TEXTO_IMAGEM, type Dados } from "./cadastro";

/**
 * Confere e grava as colunas e as listas de uma vez só. Devolve a data do envio, ou null se faltar algo.
 * `envio` é o atleta enviando: registra a data e as autorizações. A equipe grava sem mexer em nenhuma das duas.
 */
export async function gravarColunas(id: string, dados: Dados, envio: boolean): Promise<Date | null> {
  const [foto] = await sql`
    select 1 from arquivos where atleta_id = ${id} and categoria = 'perfil' and situacao = 'pronto' limit 1`;
  if (conferir(dados, Boolean(foto)).some((e) => Object.keys(e).length)) return null;
  const c = converter(dados);
  const colunas = Object.keys(c.atleta);
  const [gravado] = await sql.transacao([
    {
      text: `update atletas set ${colunas.map((nome, i) => `${nome} = $${i + 3}`).join(", ")}, rascunho = rascunho || $2::jsonb
         ${envio ? ", situacao = 'enviado', enviado_em = now(), atualizado_em = now()" : ""}
       where id = $1 returning enviado_em`,
      values: [id, JSON.stringify(envio ? dados : {}), ...Object.values(c.atleta)],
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
    ...(envio
      ? [sql.pedido`insert into consentimentos (atleta_id, tipo, aceito, versao, texto) values
          (${id}, 'dados', true, ${CONSENTIMENTO_VERSAO}, ${TEXTO_DADOS}),
          (${id}, 'imagem', ${c.atleta.autoriza_imagem}, ${CONSENTIMENTO_VERSAO}, ${TEXTO_IMAGEM})`]
      : []),
  ]);
  return gravado[0]?.enviado_em ?? null;
}
