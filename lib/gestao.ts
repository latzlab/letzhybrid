import "server-only";
import { dataIso, NUMEROS, nomeSimples, segundos, TAMANHOS, TENIS, type ProvaDados } from "./cadastro";
import type { Membro, NoPainel } from "./equipe";
import { haQuanto } from "@/app/painel/formato";
import { calendario, HOJE } from "./perfil";

export type Pessoa = Pick<NoPainel, "id" | "nome">;
export type ProvaDoTime = { chave: string; evento: string; data: string; iso: string; cidade: string; dias: number | null; quem: (Pessoa & { formato: string })[] };

const formato = (p: ProvaDados) => [p.modalidade !== "HYROX" && p.modalidade, p.categoria, p.parceiro.trim() && `com ${p.parceiro.trim()}`].filter(Boolean).join(" · ");

/** O calendário de todos, juntando quem vai para a mesma prova no mesmo dia. As que já passaram ficam de fora. */
export function provasDoTime(time: Membro[], hoje = HOJE()): ProvaDoTime[] {
  const juntas = new Map<string, ProvaDoTime>();
  for (const { a, d } of time)
    for (const p of calendario(d, hoje).provas) {
      const iso = dataIso(p.data);
      if (iso && iso < hoje) continue;
      const chave = `${iso}|${nomeSimples(p.evento)}`;
      const prova = juntas.get(chave) ?? {
        chave, evento: p.evento.trim(), data: p.data, iso, cidade: p.cidade.trim(),
        dias: iso ? Math.round((Date.parse(iso) - Date.parse(hoje)) / 86_400_000) : null, quem: [],
      };
      prova.cidade ||= p.cidade.trim();
      prova.quem.push({ id: a.id, nome: a.nome, formato: formato(p) });
      juntas.set(chave, prova);
    }
  return [...juntas.values()].sort((x, y) => (x.iso || "9").localeCompare(y.iso || "9") || x.evento.localeCompare(y.evento, "pt-BR"));
}

/** Resultados que o time já registrou, do mais novo para o mais antigo. */
export const resultadosDoTime = (time: Membro[]) =>
  time
    .flatMap(({ a, d }) => d.provas.filter((p) => p.evento.trim()).map((p) => ({ id: a.id, nome: a.nome, formato: formato(p), ...p })))
    .sort((x, y) => dataIso(y.data).localeCompare(dataIso(x.data)));

/** A melhor marca de cada número e quem fez. Tempo: menor ganha. Carga: maior ganha. */
export function marcasDoTime(time: Membro[]) {
  return NUMEROS.map((g) => ({
    titulo: g.titulo,
    itens: g.itens.map((n) => {
      const validas = time.flatMap(({ a, d }) => {
        const texto = d.numeros[n.chave]?.trim() ?? "";
        const v = n.unidade === "tempo" ? segundos(texto) : Number(texto.replace(",", ".")) || null;
        return v ? [{ id: a.id, nome: a.nome, texto: n.unidade === "kg" ? `${texto} kg` : texto, v }] : [];
      });
      validas.sort((x, y) => (n.unidade === "tempo" ? x.v - y.v : y.v - x.v));
      return { chave: n.chave, rotulo: n.rotulo, detalhe: n.detalhe, melhor: validas[0], quantos: validas.length };
    }),
  }));
}

export const CORTES = [["feminino", "Feminino"], ["masculino", "Masculino"]] as const;
const PECAS = [["camisetaCorte", "corte"], ["camiseta", "camiseta"], ["short", "short"], ["tenis", "tênis"]] as const;

/** Quantidade de cada tamanho e quem ainda não informou. */
export function uniformes(time: Membro[]) {
  const linhas = time.map(({ a, d }) => ({
    id: a.id, nome: a.nome, corte: d.camisetaCorte, camiseta: d.camiseta, short: d.short, tenis: d.tenis,
    faltam: PECAS.filter(([c]) => !d[c]).map(([, nome]) => nome),
  }));
  const contar = (filtro: (l: (typeof linhas)[number]) => boolean) => linhas.filter(filtro).length;
  const camisetas = CORTES.map(([v, nome]) => ({ nome, tamanhos: TAMANHOS.map((t) => contar((l) => l.corte === v && l.camiseta === t)) }));
  const shorts = TAMANHOS.map((t) => [t, contar((l) => l.short === t)] as const);
  const tenis = TENIS.map((t) => [t, contar((l) => l.tenis === t)] as const).filter(([, n]) => n);
  const completos = contar((l) => !l.faltam.length);
  const lista = (itens: (readonly [string, number])[]) => itens.filter(([, n]) => n).map(([t, n]) => `${t}: ${n}`).join(", ") || "nenhum";
  const resumo = [
    `Uniformes LETZ Hybrid Club (${completos} de ${linhas.length} atletas com as medidas completas)`,
    ...camisetas.map((c) => `Camiseta, corte ${c.nome.toLowerCase()}: ${lista(TAMANHOS.map((t, i) => [t, c.tamanhos[i]] as const))}`),
    `Short: ${lista(shorts)}`,
    `Tênis: ${lista(tenis)}`,
  ].join("\n");
  return { linhas, camisetas, shorts, tenis, completos, resumo };
}

const DOIS_DIAS = 48 * 3_600_000;
export type Aviso = { a: NoPainel; motivo: string; desde: string | null; acao: "revisar" | "chamar" };

/** O que espera uma ação da equipe, do mais urgente para o menos. Quem está pausado fica de fora. */
export function precisaDeVoce(time: Membro[], agora = Date.now()): Aviso[] {
  const ha = (iso: string | null) => (iso ? haQuanto(iso, agora) : "");
  const avisos: Aviso[][] = [[], [], [], [], []];
  for (const { a } of time) {
    if (a.situacao === "pausado" || a.situacao === "convidado") continue;
    const ultimo = [a.mudanca, a.visto].filter((v): v is string => Boolean(v)).sort().at(-1) ?? null;
    if (a.enviado && !a.mudouDepois) {
      if (a.revisado === "nao") avisos[0].push({ a, motivo: `Enviou ${ha(a.enviado)}. Falta revisar.`, desde: a.enviado, acao: "revisar" });
      if (a.revisado === "mudou") avisos[1].push({ a, motivo: `Mudou ${ha(a.mudanca)}, depois da revisão.`, desde: a.mudanca, acao: "revisar" });
    } else if (a.mudouDepois) {
      if (!a.online) avisos[2].push({ a, motivo: `Mudou ${ha(a.mudanca)}, depois do envio, e não enviou de novo.`, desde: a.mudanca, acao: "chamar" });
    } else if (!a.online && a.feitas.slice(0, 7).every(Boolean)) {
      avisos[3].push({ a, motivo: "Preencheu tudo. Falta enviar.", desde: ultimo, acao: "chamar" });
    } else if (ultimo && agora - Date.parse(ultimo) > DOIS_DIAS) {
      avisos[4].push({ a, motivo: `Parou ${ha(ultimo)}, no meio do cadastro.`, desde: ultimo, acao: "chamar" });
    }
  }
  return avisos.flatMap((g) => g.sort((x, y) => (x.desde ?? "").localeCompare(y.desde ?? "")));
}
