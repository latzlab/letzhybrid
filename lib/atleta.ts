import "server-only";
import { cache } from "react";
import { assinar, iguais } from "./assinatura";
import { sql } from "./banco";
import { urlArquivo } from "./armazenamento";
import { dentroDoPainel } from "./painel";
import { mascaraTelefone, Rascunho, type Arquivo, type Dados } from "./cadastro";

export type Atleta = {
  id: string;
  nome_convite: string;
  whatsapp_convite: string | null;
  link_versao: number;
  tem_senha: boolean;
  situacao: "convidado" | "preenchendo" | "enviado";
  rascunho: unknown;
  atualizado_em: Date;
  enviado_em: Date | null;
  pausado_em: Date | null;
};

// O link carrega o id do atleta e uma assinatura. Nada secreto fica gravado no banco.
const prova = (id: string, versao: number) => assinar("convite", `${id}:${versao}`).subarray(0, 16);

export function codigoDoLink(a: Pick<Atleta, "id" | "link_versao">) {
  const id = Buffer.from(a.id.replaceAll("-", ""), "hex");
  return Buffer.concat([id, prova(a.id, a.link_versao)]).toString("base64url");
}
export const linkPessoal = (a: Pick<Atleta, "id" | "link_versao">) =>
  `${(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")}/a/${codigoDoLink(a)}`;

export const atletaDoLink = cache(async (codigo: string): Promise<Atleta | null> => {
  if (!/^[\w-]{43}$/.test(codigo)) return null;
  const bytes = Buffer.from(codigo, "base64url");
  if (bytes.length !== 32) return null;
  const id = bytes.subarray(0, 16).toString("hex").replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
  const [atleta] = (await sql`
    select id, nome_convite, whatsapp_convite, link_versao, senha_hash is not null as tem_senha, situacao, rascunho, atualizado_em, enviado_em, pausado_em
    from atletas where id = ${id}`) as Atleta[];
  return atleta && iguais(bytes.subarray(16), prova(atleta.id, atleta.link_versao)) ? atleta : null;
});

const EQUIPE = "equipe:";
/** Credencial que o painel usa no lugar do link pessoal. Só vale junto com a sessão do painel. */
export const convitePelaEquipe = (id: string) => EQUIPE + id;

/** Quem está pedindo: o atleta, pelo link pessoal, ou a equipe, pelo painel. Cadastro pausado só abre para a equipe. */
export async function atletaDaRequisicao(r: Request): Promise<(Atleta & { equipe: boolean }) | null> {
  const convite = r.headers.get("x-convite") ?? "";
  if (convite.startsWith(EQUIPE)) {
    const atleta = (await dentroDoPainel()) ? await atletaPorId(convite.slice(EQUIPE.length)) : null;
    return atleta && { ...atleta, equipe: true };
  }
  const atleta = await atletaDoLink(convite);
  return atleta && !atleta.pausado_em ? { ...atleta, equipe: false } : null;
}
export async function atletaPorId(id: string): Promise<Atleta | null> {
  const [atleta] = (await sql`
    select id, nome_convite, whatsapp_convite, link_versao, senha_hash is not null as tem_senha, situacao, rascunho,
      atualizado_em, enviado_em, pausado_em
    from atletas where id::text = ${id}`) as Atleta[];
  return atleta ?? null;
}

/** O WhatsApp mostra alguns celulares sem o nono dígito; o formulário já sugere com ele. */
function celular(whatsapp: string | null) {
  const d = (whatsapp ?? "").replace(/^55/, "");
  return mascaraTelefone(d.length === 10 ? `${d.slice(0, 2)}9${d.slice(2)}` : d);
}

export function dadosDoAtleta(a: Atleta): Dados {
  const dados = Rascunho.parse(a.rascunho ?? {});
  if (a.situacao !== "convidado") return dados;
  return { ...dados, nome: dados.nome || a.nome_convite, telefone: dados.telefone || celular(a.whatsapp_convite) };
}

export async function arquivosDoAtleta(id: string): Promise<Arquivo[]> {
  const linhas = await sql`
    select id, categoria, nome, tipo, tamanho from arquivos
    where atleta_id = ${id} and situacao = 'pronto' order by criado_em`;
  return linhas.map((l) => ({ ...l, tamanho: Number(l.tamanho), url: urlArquivo(l.id) }) as Arquivo);
}
