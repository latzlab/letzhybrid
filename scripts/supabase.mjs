// Prepara o projeto do Supabase para um ambiente: "teste" ou "producao".
// Cria um esquema, um usuário do banco que só enxerga esse esquema e um bucket privado.
// Uso: node scripts/supabase.mjs teste <ref do projeto> <arquivo .env de destino>
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { LIMITES, TIPOS } from "../lib/limites.mjs";

const [ambiente, ref, destino] = process.argv.slice(2);
if (!["teste", "producao"].includes(ambiente) || !/^[a-z]{20}$/.test(ref ?? "") || !destino)
  throw new Error("Uso: node scripts/supabase.mjs teste|producao <ref> <arquivo .env>");
if (existsSync(destino)) throw new Error(`${destino} já existe. Rodar de novo trocaria a senha do banco.`);

const nome = ambiente === "producao" ? "letz_hybrid" : "letz_hybrid_teste";
const senha = randomBytes(24).toString("hex");
const bucket = nome.replaceAll("_", "-");
const maximo = Math.max(...Object.values(LIMITES).map((l) => l.tamanho));
const tipos = [...new Set([...Object.values(TIPOS), "application/octet-stream"])];
const cli = (...args) => execFileSync("supabase", args, { encoding: "utf8", stdio: ["pipe", "pipe", "inherit"] });

const sql = `
do $$ begin
  if not exists (select 1 from pg_roles where rolname = '${nome}') then create role ${nome} login; end if;
end $$;
alter role ${nome} with password '${senha}';
alter role ${nome} set search_path = ${nome};
grant ${nome} to postgres;
create schema if not exists ${nome} authorization ${nome};
revoke all on schema ${nome} from public;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('${bucket}', '${bucket}', false, ${maximo}, array[${tipos.map((t) => `'${t}'`).join(",")}])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;`;
// Pelo arquivo, e não pela linha de comando, para a senha não aparecer na lista de processos.
const arquivo = `${destino}.sql`;
writeFileSync(arquivo, sql, { mode: 0o600 });
try {
  cli("db", "query", "--project-ref", ref, "--linked", "--file", arquivo);
} finally {
  execFileSync("rm", ["-f", arquivo]);
}
const resposta = JSON.parse(cli("projects", "api-keys", "--project-ref", ref, "--reveal", "-o", "json"));
const chaves = Array.isArray(resposta) ? resposta : (resposta.api_keys ?? resposta.keys);
const secreta = chaves.find((c) => c.type === "secret")?.api_key;
if (!secreta) throw new Error("Não achei a chave secreta do projeto.");

const pooler = process.env.SUPABASE_POOLER ?? "aws-1-us-west-2.pooler.supabase.com";
writeFileSync(
  destino,
  `# Supabase, ambiente ${ambiente}
BANCO_AMBIENTE=${ambiente}
DATABASE_URL="postgresql://${nome}.${ref}:${senha}@${pooler}:6543/postgres"
SUPABASE_URL=https://${ref}.supabase.co
SUPABASE_CHAVE_SECRETA=${secreta}
SUPABASE_BUCKET=${bucket}
`,
  { mode: 0o600 },
);
console.log(`Pronto: esquema ${nome}, bucket ${bucket}, variáveis em ${destino}`);
