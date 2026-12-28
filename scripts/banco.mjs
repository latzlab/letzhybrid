// Aplica os arquivos de db/ no banco do .env.local. Pode rodar mais de uma vez.
import { readdir, readFile } from "node:fs/promises";
import { abrirBanco } from "../lib/conexao.mjs";

const pasta = new URL("../db/", import.meta.url);
const banco = abrirBanco();
const cliente = await banco.connect();
try {
  for (const arquivo of (await readdir(pasta)).filter((n) => n.endsWith(".sql")).sort()) {
    await cliente.query("begin");
    await cliente.query(await readFile(new URL(arquivo, pasta), "utf8"));
    await cliente.query("commit");
    console.log("aplicado:", arquivo);
  }
  const { rows } = await cliente.query(
    "select table_name from information_schema.tables where table_schema = current_schema() order by 1",
  );
  console.log("tabelas:", rows.map((r) => r.table_name).join(", "));
} finally {
  cliente.release();
  await banco.end();
}
