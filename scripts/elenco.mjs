// Cria os convites a partir de dados/elenco.json: [{ "nome": "...", "whatsapp": "5511..." }]
// Quem já está na base (mesmo WhatsApp) é ignorado, então pode rodar de novo.
import { readFile } from "node:fs/promises";
import { abrirBanco, criarSql } from "../lib/conexao.mjs";

const banco = abrirBanco();
const sql = criarSql(banco);
const elenco = JSON.parse(await readFile(new URL("../dados/elenco.json", import.meta.url), "utf8"));
let novos = 0;
for (const { nome, whatsapp } of elenco) {
  const criado = await sql`
    insert into atletas (nome_convite, whatsapp_convite)
    select ${nome}, ${whatsapp}
    where not exists (select 1 from atletas where whatsapp_convite = ${whatsapp})
    returning id`;
  novos += criado.length;
}
console.log(`${novos} convites criados, ${elenco.length - novos} já existiam.`);
await banco.end();
