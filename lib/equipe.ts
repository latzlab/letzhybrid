import "server-only";
import { cache } from "react";
import { linkPessoal, type Atleta } from "./atleta";
import { urlArquivo } from "./armazenamento";
import { sql } from "./banco";
import { ETAPAS, progresso, Rascunho, resumir, type Arquivo, type Dados, type ResumoEtapa } from "./cadastro";

export type Situacao = Atleta["situacao"] | "pausado";
export type NoPainel = {
  id: string;
  nome: string;
  convite: string;
  whatsapp: string | null;
  foto: string | null;
  link: string;
  situacao: Situacao;
  temSenha: boolean;
  feitas: boolean[];
  etapas: ResumoEtapa[];
  /** Etapa em que o atleta está (1 a 8), 0 na abertura, null se nunca abriu. */
  etapa: number | null;
  online: boolean;
  visto: string | null;
  mudanca: string | null;
  enviado: string | null;
  mudouDepois: boolean;
  editadoEquipe: string | null;
  revisado: "sim" | "mudou" | "nao";
};
type Linha = Atleta & {
  etapa_atual: number | null;
  visto_em: Date | null;
  revisado_em: Date | null;
  editado_equipe_em: Date | null;
  ultimo_arquivo: Date | null;
  arquivos: Pick<Arquivo, "id" | "categoria">[];
};

export type Membro = { a: NoPainel; d: Dados; fotos: number; videos: number };

/** O time com tudo o que o painel mostra. Com `id`, só aquele atleta. */
export const verTime = async (id?: string): Promise<NoPainel[]> => (await ler(id)).map((m) => m.a);
/** O mesmo, com as respostas do cadastro. Só para montar páginas no servidor. */
export const verRespostas = () => ler(undefined);

// O menu e a página pedem os mesmos dados: uma consulta só por carregamento.
const ler = cache(async (id: string | undefined): Promise<Membro[]> => {
  const linhas = (await sql`
    select a.id, a.nome_convite, a.whatsapp_convite, a.link_versao, a.senha_hash is not null as tem_senha, a.situacao, a.rascunho,
      a.atualizado_em, a.enviado_em, a.pausado_em, a.etapa_atual, a.visto_em, a.revisado_em, a.editado_equipe_em,
      f.ultimo as ultimo_arquivo, coalesce(f.lista, '[]'::jsonb) as arquivos
    from atletas a left join lateral (
      select jsonb_agg(jsonb_build_object('id', id, 'categoria', categoria)) as lista, max(criado_em) as ultimo
      from arquivos where atleta_id = a.id and situacao = 'pronto') f on true
    where ${id ?? null}::text is null or a.id::text = ${id ?? null}
    order by a.nome_convite`) as Linha[];
  return linhas.map((a) => {
    const d = Rascunho.parse(a.rascunho);
    const iso = (v: Date | null) => (v ? v.toISOString() : null);
    const comecou = a.situacao !== "convidado";
    const mudancas = [comecou ? a.atualizado_em : null, a.editado_equipe_em, a.ultimo_arquivo].filter((v): v is Date => v !== null);
    const mudanca = mudancas.length ? new Date(Math.max(...mudancas.map(Number))) : null;
    const mudouDepois = Boolean(a.enviado_em && a.atualizado_em > a.enviado_em);
    const enviado = a.situacao === "enviado" && !mudouDepois;
    const feitas = progresso(d, a.arquivos, enviado);
    const foto = a.arquivos.find((f) => f.categoria === "perfil");
    const quantos = (c: string) => a.arquivos.filter((f) => f.categoria === c).length;
    const no: NoPainel = {
      id: a.id,
      nome: d.nome || a.nome_convite,
      convite: a.nome_convite,
      whatsapp: a.whatsapp_convite,
      foto: foto ? urlArquivo(foto.id) : null,
      link: linkPessoal(a),
      situacao: a.pausado_em ? "pausado" : a.situacao,
      temSenha: a.tem_senha,
      feitas,
      etapas: resumir(d, a.arquivos, enviado),
      // Quem começou antes deste acompanhamento existir: supõe a primeira etapa incompleta.
      etapa: a.etapa_atual ?? (comecou ? Math.max(0, feitas.indexOf(false)) + 1 : null),
      online: Boolean(a.visto_em && !a.pausado_em && Date.now() - Number(a.visto_em) < 150_000),
      visto: iso(a.visto_em),
      mudanca: iso(mudanca),
      enviado: iso(a.enviado_em),
      mudouDepois,
      editadoEquipe: iso(a.editado_equipe_em),
      revisado: !a.revisado_em ? "nao" : mudanca && mudanca > a.revisado_em ? "mudou" : "sim",
    };
    return { a: no, d, fotos: quantos("foto"), videos: quantos("video") };
  });
});

/** Mensagem pronta para o WhatsApp, de acordo com o ponto em que a pessoa parou. */
export function mensagemPara(a: NoPainel) {
  const oi = `Fala, ${a.nome.split(" ")[0]}!`;
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const entrar = a.temSenha ? `Entre em ${site}, em "Já tenho cadastro", com o seu e-mail e a sua senha.` : `Este é o seu link: ${a.link}`;
  if (a.situacao === "enviado" && a.mudouDepois) return `${oi} Você mudou dados depois de enviar o cadastro. Falta só enviar de novo. ${entrar}\n\nLETZ BORA!`;
  if (a.situacao === "enviado" || a.situacao === "pausado") return oi;
  if (!a.temSenha) return `${oi} Este é o seu link para o cadastro do time LETZ Hybrid Club. É só seu e salva sozinho, pode parar e voltar: ${a.link}\n\nLETZ BORA!`;
  const faltam = ETAPAS.filter((_, i) => i < 7 && !a.feitas[i]).map((e) => e.titulo);
  return `${oi} Seu cadastro do time está quase lá. ${faltam.length ? `Falta: ${faltam.join(", ")}.` : "Falta só enviar."} ${entrar}\n\nLETZ BORA!`;
}
