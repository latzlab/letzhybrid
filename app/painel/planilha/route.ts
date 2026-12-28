import { sql } from "@/lib/banco";
import { limparInstagram, Rascunho, TODOS_NUMEROS, type Dados } from "@/lib/cadastro";
import { dentroDoPainel } from "@/lib/painel";
import { dataHora, SITUACAO } from "../formato";

const COLUNAS: [string, (d: Dados) => string][] = [
  ["Nome", (d) => d.nome], ["Nome de atleta", (d) => d.apelido], ["Nascimento", (d) => d.nascimento],
  ["Categoria", (d) => d.categoria], ["E-mail", (d) => d.email], ["WhatsApp", (d) => d.telefone],
  ["Instagram", (d) => (d.instagram ? `instagram.com/${limparInstagram(d.instagram)}` : "")],
  ["CEP", (d) => d.cep], ["Rua", (d) => d.rua], ["Número", (d) => d.numero], ["Complemento", (d) => d.complemento],
  ["Bairro", (d) => d.bairro], ["Cidade", (d) => d.cidade], ["Estado", (d) => d.uf],
  ["Emergência", (d) => d.emergenciaNome], ["Telefone de emergência", (d) => d.emergenciaTelefone],
  ["Altura (cm)", (d) => d.altura], ["Peso (kg)", (d) => d.peso], ["Corte", (d) => d.camisetaCorte],
  ["Camiseta", (d) => d.camiseta], ["Short", (d) => d.short], ["Tênis", (d) => d.tenis],
  ["Em uma frase", (d) => d.bioCurta], ["Profissão", (d) => d.profissao], ["Onde treina", (d) => d.localTreino],
  ["Estrutura própria", (d) => (d.temEstrutura === "sim" ? d.estruturaNome || "Sim" : "")],
  ["Provas", (d) => d.provas.filter((p) => p.evento).map((p) => [p.evento, p.categoria, p.tempo].filter(Boolean).join(" ")).join(" | ")],
  ["Calendário 2027", (d) => d.alvos.filter((p) => p.evento).map((p) => p.evento).join(" | ")],
  ...TODOS_NUMEROS.map((n): [string, (d: Dados) => string] => [n.rotulo, (d) => d.numeros[n.chave] ?? ""]),
  ["Marcas", (d) => d.parceiros.filter((p) => p.marca).map((p) => p.marca).join(" | ")],
  ["Uso de imagem", (d) => ({ sim: "Autorizou", nao: "Não autorizou" })[d.autorizaImagem] ?? ""],
];

// Texto que começa com =, +, - ou @ viraria fórmula no Excel. O apóstrofo impede.
const celula = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;

export async function GET() {
  if (!(await dentroDoPainel())) return new Response("Entre no painel primeiro.", { status: 401 });
  const time = await sql`select nome_convite, situacao, rascunho, enviado_em, pausado_em from atletas order by nome_convite`;
  const linhas = [
    ["Convite", "Situação", "Enviado em", ...COLUNAS.map(([nome]) => nome)],
    ...time.map((a) => {
      const d = Rascunho.parse(a.rascunho);
      return [a.nome_convite, SITUACAO[(a.pausado_em ? "pausado" : a.situacao) as keyof typeof SITUACAO], a.enviado_em ? dataHora(a.enviado_em) : "", ...COLUNAS.map(([, ler]) => ler(d))];
    }),
  ];
  // BOM e ponto e vírgula: o Excel em português abre com acentos e colunas certas.
  return new Response(`\ufeff${linhas.map((l) => l.map(celula).join(";")).join("\r\n")}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="time-letz-hybrid-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
