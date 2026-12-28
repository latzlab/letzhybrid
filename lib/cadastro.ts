// Regras do cadastro, usadas igual no navegador e no servidor.
import { z } from "zod";
import { LIMITES, MB, TIPOS } from "./limites.mjs";

export { LIMITES, TIPOS };

export const ETAPAS = [
  { chave: "voce", titulo: "Você", texto: "Quem é você e como a gente te encontra." },
  { chave: "endereco", titulo: "Endereço", texto: "Para onde vai o seu uniforme." },
  { chave: "medidas", titulo: "Medidas", texto: "O uniforme é feito com estes números." },
  { chave: "historia", titulo: "História", texto: "O que vai no seu perfil. Escreva do seu jeito." },
  { chave: "provas", titulo: "Provas", texto: "O que você já correu e o que vem em 2027." },
  { chave: "numeros", titulo: "Números", texto: "Tempo, split e carga. Preencha só o que você tem." },
  { chave: "conteudo", titulo: "Conteúdo", texto: "Fotos, vídeos, redes e as marcas que já estão com você." },
  { chave: "fechar", titulo: "Fechar", texto: "Confira, autorize e envie." },
] as const;

export const TAMANHOS = ["PP", "P", "M", "G", "GG", "XGG"] as const;
export const TENIS = Array.from({ length: 16 }, (_, i) => String(33 + i));
export const UFS =
  "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
export const MODALIDADES = ["HYROX", "Corrida de rua", "Trail", "Triathlon", "CrossFit", "Outra"];
export const CATEGORIAS_PROVA = [
  "Individual Pro",
  "Individual Open",
  "Dupla Pro",
  "Dupla Open",
  "Dupla mista",
  "Relay",
  "Outra",
];

type Numero = { chave: string; rotulo: string; detalhe?: string; unidade: "tempo" | "kg" };
export const NUMEROS: { titulo: string; dica: string; itens: Numero[] }[] = [
  {
    titulo: "HYROX, prova completa",
    dica: "Seu melhor tempo oficial em cada formato.",
    itens: [
      { chave: "hyrox_individual_pro", rotulo: "Individual Pro", unidade: "tempo" },
      { chave: "hyrox_individual_open", rotulo: "Individual Open", unidade: "tempo" },
      { chave: "hyrox_dupla", rotulo: "Dupla", unidade: "tempo" },
      { chave: "hyrox_dupla_mista", rotulo: "Dupla mista", unidade: "tempo" },
    ],
  },
  {
    titulo: "Estações",
    dica: "Seu melhor split em prova.",
    itens: [
      { chave: "skierg", rotulo: "SkiErg", detalhe: "1.000 m", unidade: "tempo" },
      { chave: "sled_push", rotulo: "Sled push", detalhe: "50 m", unidade: "tempo" },
      { chave: "sled_pull", rotulo: "Sled pull", detalhe: "50 m", unidade: "tempo" },
      { chave: "burpee_broad_jump", rotulo: "Burpee broad jump", detalhe: "80 m", unidade: "tempo" },
      { chave: "remo", rotulo: "Remo", detalhe: "1.000 m", unidade: "tempo" },
      { chave: "farmers_carry", rotulo: "Farmers carry", detalhe: "200 m", unidade: "tempo" },
      { chave: "sandbag_lunges", rotulo: "Sandbag lunges", detalhe: "100 m", unidade: "tempo" },
      { chave: "wall_balls", rotulo: "Wall balls", detalhe: "100 reps", unidade: "tempo" },
    ],
  },
  {
    titulo: "Corrida",
    dica: "Recorde pessoal em cada distância.",
    itens: [
      { chave: "corrida_5k", rotulo: "5 km", unidade: "tempo" },
      { chave: "corrida_10k", rotulo: "10 km", unidade: "tempo" },
      { chave: "corrida_21k", rotulo: "Meia maratona", unidade: "tempo" },
      { chave: "corrida_42k", rotulo: "Maratona", unidade: "tempo" },
    ],
  },
  {
    titulo: "Força",
    dica: "Uma repetição máxima.",
    itens: [
      { chave: "agachamento", rotulo: "Agachamento", unidade: "kg" },
      { chave: "levantamento_terra", rotulo: "Levantamento terra", unidade: "kg" },
    ],
  },
];
export const TODOS_NUMEROS = NUMEROS.flatMap((g) => g.itens);

export const CONSENTIMENTO_VERSAO = "2026-12-28";
export const TEXTO_DADOS =
  "Autorizo o LETZ Hybrid Club e a LETZ LAB, que cuida da operação do time, a guardar e usar os dados deste cadastro para gerir o time: contato, uniforme, envios, inscrições em provas e meu perfil de atleta. Endereço, telefone, medidas e contato de emergência não são publicados. Posso pedir correção ou exclusão quando quiser.";
export const TEXTO_IMAGEM =
  "Autorizo o uso das fotos, dos vídeos, do meu nome e dos meus resultados no site, nas redes e nas apresentações do LETZ Hybrid Club. Campanha paga de marca é combinada à parte. Posso retirar esta autorização quando quiser.";

const t = (max: number) => z.string().max(max).default("");
const Prova = z.object({
  evento: t(120),
  modalidade: t(40),
  categoria: t(40),
  data: t(10),
  cidade: t(80),
  parceiro: t(80),
  tempo: t(10),
  posicaoGeral: t(6),
  posicaoIdade: t(6),
  link: t(500),
});
const Parceiro = z.object({ marca: t(80), segmento: t(80), vigencia: t(60), exclusivo: t(8) });

export const Rascunho = z.object({
  nome: t(120), apelido: t(40), nascimento: t(10), categoria: t(10), email: t(160), telefone: t(20), instagram: t(120),
  cep: t(9), rua: t(160), numero: t(20), complemento: t(80), bairro: t(80), cidade: t(80), uf: t(2),
  emergenciaNome: t(120), emergenciaTelefone: t(20), emergenciaRelacao: t(40),
  altura: t(6), peso: t(6), camiseta: t(4), camisetaCorte: t(10), short: t(4), tenis: t(4),
  bioCurta: t(280), bio: t(4000), profissao: t(80), esporteOrigem: t(80), hyroxDesde: t(4), treinosSemana: t(2),
  localTreino: t(120), treinador: t(80), temEstrutura: t(3), estruturaNome: t(120), estruturaCidade: t(80), titulos: t(2000),
  provas: z.array(Prova).max(40).default([]),
  alvos: z.array(Prova).max(20).default([]),
  numeros: z.record(z.string().max(40), z.string().max(10)).default({}),
  strava: t(300), tiktok: t(300), youtube: t(300), site: t(300),
  links: z.array(z.string().max(500)).max(20).default([]),
  parceiros: z.array(Parceiro).max(20).default([]),
  autorizaDados: z.boolean().default(false),
  autorizaImagem: t(3),
});
export type Dados = z.infer<typeof Rascunho>;
export type ProvaDados = z.infer<typeof Prova>;
export type ParceiroDados = z.infer<typeof Parceiro>;
export const provaVazia = (): ProvaDados => Prova.parse({});
export const parceiroVazio = (): ParceiroDados => Parceiro.parse({});

export type CategoriaArquivo = "perfil" | "foto" | "video" | "outro";
export type Arquivo = { id: string; categoria: CategoriaArquivo; nome: string; tipo: string; tamanho: number; url: string };

const emailValido = (v: string) => v.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const SENHA_MINIMO = 8;
/** Motivo para recusar o e-mail ou a senha de acesso, ou vazio quando está certo. */
export function recusaAcesso(email: string, senha: string) {
  if (!emailValido(email)) return "Confira o e-mail.";
  if (senha.length < SENHA_MINIMO) return `A senha precisa de ${SENHA_MINIMO} caracteres ou mais.`;
  return senha.length > 200 ? "A senha passou de 200 caracteres." : "";
}
/** Para comparar nomes sem depender de acento, maiúscula ou espaço sobrando. */
export const nomeSimples = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

export const extensao = (nome: string) => (nome.includes(".") ? nome.split(".").pop()!.toLowerCase() : "");

/** Devolve o motivo da recusa, ou vazio quando o arquivo pode subir. */
export function recusaArquivo(categoria: CategoriaArquivo, nome: string, tamanho: number, jaTem: number) {
  const limite = LIMITES[categoria];
  if (!limite.aceita.includes(extensao(nome))) return `Formato não aceito aqui. Use ${limite.aceita.join(", ")}.`;
  if (tamanho <= 0) return "Este arquivo está vazio.";
  if (tamanho > limite.tamanho) return `Passou do limite de ${limite.tamanho / MB} MB.${categoria === "video" ? " Cole o link do Drive." : ""}`;
  if (categoria !== "perfil" && jaTem >= limite.quantos) return `O limite é de ${limite.quantos} arquivos.`;
  return "";
}

// ---------- Formatos ----------
export const digitos = (v: string) => v.replace(/\D/g, "");

export function mascaraTelefone(v: string) {
  const d = digitos(v).slice(0, 11);
  if (d.length <= 2) return d;
  const corte = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${d.length > corte ? `-${d.slice(corte)}` : ""}`;
}
export function mascaraCep(v: string) {
  const d = digitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}
export function mascaraData(v: string) {
  const d = digitos(v).slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("/");
}
/** Lê os números da direita para a esquerda: 10530 vira 1:05:30. */
export function mascaraTempo(v: string) {
  const d = digitos(v).replace(/^0+/, "").slice(0, 6);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, -2)}:${d.slice(-2)}`;
  return `${d.slice(0, -4)}:${d.slice(-4, -2)}:${d.slice(-2)}`;
}
export function segundos(v: string): number | null {
  const partes = v.split(":").map(Number);
  if (partes.length < 2 || partes.length > 3 || partes.some((n) => !Number.isInteger(n))) return null;
  const [s, m, h = 0] = partes.reverse();
  if (s > 59 || (partes.length === 3 && m > 59)) return null;
  return h * 3600 + m * 60 + s || null;
}
export function tempo(total: number) {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
export function limparInstagram(v: string) {
  return v.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").split(/[/?]/)[0].toLowerCase();
}
/** Aceita 182, 1,82 ou 1.82. */
export function centimetros(v: string) {
  const n = Number(v.replace(",", "."));
  return Math.round(n > 0 && n < 3 ? n * 100 : n);
}
const decimal = (v: string) => Number(v.replace(",", "."));
export function enderecoWeb(v: string) {
  const texto = v.trim();
  if (!texto) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`);
    return url.hostname.includes(".") && /^https?:$/.test(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}
/** 08/03/1994 vira 1994-03-08. Vazio quando a data não existe. */
export function dataIso(v: string) {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v.trim());
  if (!partes) return "";
  const iso = `${partes[3]}-${partes[2]}-${partes[1]}`;
  const d = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : "";
}
function idade(nascimento: Date, hoje = new Date()) {
  let anos = hoje.getUTCFullYear() - nascimento.getUTCFullYear();
  const antes =
    hoje.getUTCMonth() < nascimento.getUTCMonth() ||
    (hoje.getUTCMonth() === nascimento.getUTCMonth() && hoje.getUTCDate() < nascimento.getUTCDate());
  return antes ? anos - 1 : anos;
}
const preenchida = (item: object) => Object.values(item).some((v) => String(v).trim());

// ---------- Conferência ----------
export type Erros = Record<string, string>;

/** Erros por etapa, na ordem em que os campos aparecem na tela. */
export function conferir(d: Dados, temFotoPerfil: boolean): Erros[] {
  const e: Erros[] = ETAPAS.map(() => ({}));
  const falta = (etapa: number, campo: keyof Dados, mensagem: string) => {
    if (!String(d[campo]).trim()) e[etapa][campo] = mensagem;
  };
  const tel = (v: string) => [10, 11].includes(digitos(v).length);

  if (!temFotoPerfil) e[0].perfil = "Envie sua foto de perfil.";
  if (d.nome.trim().split(/\s+/).length < 2) e[0].nome = "Escreva nome e sobrenome.";
  const nascIso = dataIso(d.nascimento);
  const nasc = nascIso ? new Date(`${nascIso}T12:00:00Z`) : null;
  if (!nasc) e[0].nascimento = "Use dia, mês e ano. Ex.: 08/03/1994.";
  else if (idade(nasc) > 90) e[0].nascimento = "Confira o ano.";
  else if (idade(nasc) < 18) e[0].nascimento = "Menor de 18 anos: fale com a equipe antes de continuar.";
  falta(0, "categoria", "Escolha a categoria em que você compete.");
  if (!emailValido(d.email)) e[0].email = "Confira o e-mail.";
  if (!tel(d.telefone)) e[0].telefone = "Informe o DDD e o número.";
  if (!/^[a-z0-9._]{1,30}$/.test(limparInstagram(d.instagram))) e[0].instagram = "Informe só o seu @, sem espaços.";

  if (digitos(d.cep).length !== 8) e[1].cep = "O CEP tem 8 números.";
  falta(1, "rua", "Informe a rua.");
  falta(1, "numero", "Informe o número. Sem número? Escreva S/N.");
  falta(1, "bairro", "Informe o bairro.");
  falta(1, "cidade", "Informe a cidade.");
  if (!UFS.includes(d.uf)) e[1].uf = "Escolha o estado.";
  if (d.emergenciaNome.trim() && !tel(d.emergenciaTelefone)) e[1].emergenciaTelefone = "Informe o DDD e o número.";
  if (!d.emergenciaNome.trim() && d.emergenciaTelefone.trim()) e[1].emergenciaNome = "De quem é este telefone?";

  const altura = centimetros(d.altura);
  if (!(altura >= 120 && altura <= 230)) e[2].altura = "Informe em centímetros. Ex.: 178.";
  const peso = decimal(d.peso);
  if (!(peso >= 35 && peso <= 200)) e[2].peso = "Informe em quilos. Ex.: 78,5.";
  falta(2, "camisetaCorte", "Escolha o corte.");
  falta(2, "camiseta", "Escolha o tamanho da camiseta.");
  falta(2, "short", "Escolha o tamanho do short.");
  falta(2, "tenis", "Escolha o número do tênis.");

  falta(3, "bioCurta", "Escreva uma frase sobre você.");
  if (d.hyroxDesde && !(Number(d.hyroxDesde) >= 2017 && Number(d.hyroxDesde) <= 2027))
    e[3].hyroxDesde = "O HYROX começou em 2017. Confira o ano.";
  if (d.treinosSemana && !(Number(d.treinosSemana) >= 1 && Number(d.treinosSemana) <= 21))
    e[3].treinosSemana = "Informe um número de 1 a 21.";

  for (const lista of ["provas", "alvos"] as const)
    d[lista].forEach((p, i) => {
      if (!preenchida(p)) return;
      const campo = (nome: string) => `${lista}.${i}.${nome}`;
      if (!p.evento.trim()) e[4][campo("evento")] = "Qual foi a prova?";
      if (p.data && !dataIso(p.data)) e[4][campo("data")] = "Use dia, mês e ano. Ex.: 12/09/2026.";
      if (p.tempo && !segundos(p.tempo)) e[4][campo("tempo")] = "Confira o tempo.";
      if (p.link.trim() && !enderecoWeb(p.link)) e[4][campo("link")] = "Confira o link.";
    });

  for (const n of TODOS_NUMEROS) {
    const v = d.numeros[n.chave]?.trim();
    if (!v) continue;
    if (n.unidade === "tempo" && !segundos(v)) e[5][`numeros.${n.chave}`] = "Confira o tempo.";
    if (n.unidade === "kg" && !(decimal(v) > 0 && decimal(v) <= 500)) e[5][`numeros.${n.chave}`] = "Confira a carga.";
  }

  for (const rede of ["strava", "youtube", "site"] as const)
    if (d[rede].trim() && !enderecoWeb(d[rede])) e[6][rede] = "Cole o link completo.";
  d.links.forEach((l, i) => {
    if (l.trim() && !enderecoWeb(l)) e[6][`links.${i}`] = "Cole o link completo.";
  });
  d.parceiros.forEach((p, i) => {
    if (preenchida(p) && !p.marca.trim()) e[6][`parceiros.${i}.marca`] = "Qual é a marca?";
  });

  if (!["sim", "nao"].includes(d.autorizaImagem)) e[7].autorizaImagem = "Escolha uma das opções.";
  if (!d.autorizaDados) e[7].autorizaDados = "Precisamos desta autorização para guardar o cadastro.";
  return e;
}

/** Etapas concluídas. As opcionais só contam quando têm algum conteúdo. */
export function progresso(d: Dados, arquivos: Pick<Arquivo, "categoria">[], enviado: boolean): boolean[] {
  const erros = conferir(d, arquivos.some((a) => a.categoria === "perfil"));
  const conteudo = [
    true,
    true,
    true,
    true,
    [...d.provas, ...d.alvos].some(preenchida),
    Object.values(d.numeros).some((v) => v.trim()),
    arquivos.some((a) => a.categoria !== "perfil") ||
      [d.strava, d.tiktok, d.youtube, d.site, ...d.links].some((v) => v.trim()) ||
      d.parceiros.some(preenchida),
    enviado,
  ];
  return erros.map((e, i) => conteudo[i] && Object.keys(e).length === 0);
}

/** Primeira etapa (0 a 7) com algo obrigatório por fazer. As opcionais em branco não seguram ninguém. */
export function etapaParaContinuar(pendencias: Erros[], feitas: boolean[]) {
  return Math.max(0, feitas.findIndex((f, i) => !f && (i === 7 || Object.keys(pendencias[i]).length > 0)));
}

// ---------- Resumo para a equipe ----------
export type ResumoEtapa = { titulo: string; estado: "completa" | "pendente" | "vazia"; detalhe: string; faltam: string[] };
const CAMPOS: (keyof Dados)[][] = [
  ["nome", "apelido", "nascimento", "categoria", "email", "telefone", "instagram"],
  ["cep", "rua", "numero", "complemento", "bairro", "cidade", "uf", "emergenciaNome", "emergenciaTelefone", "emergenciaRelacao"],
  ["altura", "peso", "camisetaCorte", "camiseta", "short", "tenis"],
  ["bioCurta", "bio", "titulos", "profissao", "esporteOrigem", "hyroxDesde", "treinosSemana", "localTreino", "treinador", "temEstrutura"],
];
const contar = (n: number, um: string, varios: string) => (n ? `${n} ${n === 1 ? um : varios}` : "");

/** O que já foi preenchido e o que falta em cada etapa. */
export function resumir(d: Dados, arquivos: Pick<Arquivo, "categoria">[], enviado: boolean): ResumoEtapa[] {
  const perfil = arquivos.some((a) => a.categoria === "perfil");
  const erros = conferir(d, perfil);
  const feitas = progresso(d, arquivos, enviado);
  const quantos = (c: CategoriaArquivo) => arquivos.filter((a) => a.categoria === c).length;
  const numeros = Object.values(d.numeros).filter((v) => v.trim()).length;
  const redes = [d.strava, d.tiktok, d.youtube, d.site].filter((v) => v.trim()).length;
  const campos = (i: number, extra = 0, totalExtra = 0) => {
    const n = CAMPOS[i].filter((c) => String(d[c]).trim()).length + extra;
    return n ? `${n} de ${CAMPOS[i].length + totalExtra} campos` : "";
  };
  const juntar = (...partes: string[]) => partes.filter(Boolean).join(", ");
  const detalhes = [
    campos(0, perfil ? 1 : 0, 1),
    campos(1),
    campos(2),
    campos(3),
    juntar(contar(d.provas.filter(preenchida).length, "prova feita", "provas feitas"), contar(d.alvos.filter(preenchida).length, "no calendário", "no calendário")),
    numeros ? `${numeros} de ${TODOS_NUMEROS.length} números` : "",
    juntar(
      contar(quantos("foto"), "foto", "fotos"), contar(quantos("video"), "vídeo", "vídeos"), contar(quantos("outro"), "arquivo", "arquivos"),
      contar(redes, "rede", "redes"), contar(d.links.filter((l) => l.trim()).length, "link", "links"),
      contar(d.parceiros.filter(preenchida).length, "marca", "marcas"),
    ),
    juntar(d.autorizaDados ? "dados autorizados" : "", { sim: "imagem autorizada", nao: "imagem não autorizada" }[d.autorizaImagem] ?? ""),
  ];
  return ETAPAS.map((e, i) => {
    const faltam = Object.values(erros[i]);
    if (i === 7 && !faltam.length && !enviado) faltam.push("Falta enviar o cadastro.");
    return { titulo: e.titulo, detalhe: detalhes[i], faltam, estado: feitas[i] ? "completa" : detalhes[i] ? "pendente" : "vazia" };
  });
}

// ---------- Conversão para as colunas ----------
const ouNulo = (v: string) => v.trim() || null;
const inteiro = (v: string) => (Number(digitos(v)) > 0 ? Number(digitos(v)) : null);

export function converter(d: Dados) {
  const prova = (situacao: "realizada" | "prevista") => (p: ProvaDados) => ({
    situacao,
    evento: p.evento.trim(),
    modalidade: ouNulo(p.modalidade),
    categoria: ouNulo(p.categoria),
    data: ouNulo(dataIso(p.data)),
    cidade: ouNulo(p.cidade),
    parceiro: ouNulo(p.parceiro),
    tempo_segundos: segundos(p.tempo),
    posicao_geral: inteiro(p.posicaoGeral),
    posicao_idade: inteiro(p.posicaoIdade),
    resultado_link: ouNulo(enderecoWeb(p.link)),
  });
  const temEstrutura = d.temEstrutura === "sim";
  return {
    atleta: {
      nome: d.nome.trim().replace(/\s+/g, " "),
      apelido: ouNulo(d.apelido),
      nascimento: dataIso(d.nascimento),
      categoria: d.categoria,
      email: d.email.trim().toLowerCase(),
      telefone: digitos(d.telefone),
      instagram: limparInstagram(d.instagram),
      cep: digitos(d.cep),
      rua: d.rua.trim(),
      numero: d.numero.trim(),
      complemento: ouNulo(d.complemento),
      bairro: d.bairro.trim(),
      cidade: d.cidade.trim(),
      uf: d.uf,
      emergencia_nome: ouNulo(d.emergenciaNome),
      emergencia_telefone: ouNulo(digitos(d.emergenciaTelefone)),
      emergencia_relacao: ouNulo(d.emergenciaRelacao),
      altura_cm: centimetros(d.altura),
      peso_kg: decimal(d.peso),
      camiseta: d.camiseta,
      camiseta_corte: d.camisetaCorte,
      short: d.short,
      tenis: Number(d.tenis),
      bio_curta: d.bioCurta.trim(),
      bio: ouNulo(d.bio),
      profissao: ouNulo(d.profissao),
      esporte_origem: ouNulo(d.esporteOrigem),
      hyrox_desde: inteiro(d.hyroxDesde),
      treinos_semana: inteiro(d.treinosSemana),
      local_treino: ouNulo(d.localTreino),
      treinador: ouNulo(d.treinador),
      tem_estrutura: d.temEstrutura ? temEstrutura : null,
      estrutura_nome: temEstrutura ? ouNulo(d.estruturaNome) : null,
      estrutura_cidade: temEstrutura ? ouNulo(d.estruturaCidade) : null,
      titulos: ouNulo(d.titulos),
      redes: JSON.stringify({
        strava: enderecoWeb(d.strava),
        tiktok: d.tiktok.trim(),
        youtube: enderecoWeb(d.youtube),
        site: enderecoWeb(d.site),
      }),
      links: JSON.stringify(d.links.map(enderecoWeb).filter(Boolean)),
      autoriza_imagem: d.autorizaImagem === "sim",
    },
    provas: [
      ...d.provas.filter(preenchida).map(prova("realizada")),
      ...d.alvos.filter(preenchida).map(prova("prevista")),
    ],
    recordes: TODOS_NUMEROS.filter((n) => d.numeros[n.chave]?.trim()).map((n) => ({
      chave: n.chave,
      segundos: n.unidade === "tempo" ? segundos(d.numeros[n.chave]) : null,
      quilos: n.unidade === "kg" ? decimal(d.numeros[n.chave]) : null,
    })),
    parceiros: d.parceiros.filter(preenchida).map((p) => ({
      marca: p.marca.trim(),
      segmento: ouNulo(p.segmento),
      vigencia: ouNulo(p.vigencia),
      exclusivo: ouNulo(p.exclusivo),
    })),
  };
}
