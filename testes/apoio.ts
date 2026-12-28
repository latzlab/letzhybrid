import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { createHmac, randomInt } from "node:crypto";
import { abrirBanco, criarSql } from "../lib/conexao.mjs";

if (process.env.BANCO_AMBIENTE === "producao") throw new Error("Os testes não rodam no banco de produção.");
export const sql = criarSql(abrirBanco());

/** Apaga do bucket de teste o que o atleta fictício enviou. */
async function limparArquivos(id: string) {
  const arquivos = await sql`select chave from arquivos where atleta_id = ${id}`;
  if (!arquivos.length) return;
  const chave = process.env.SUPABASE_CHAVE_SECRETA!;
  const r = await fetch(`${process.env.SUPABASE_URL}/storage/v1/object/${process.env.SUPABASE_BUCKET}`, {
    method: "DELETE",
    headers: { apikey: chave, authorization: `Bearer ${chave}`, "content-type": "application/json" },
    body: JSON.stringify({ prefixes: arquivos.map((a) => a.chave) }),
  });
  if (!r.ok) throw new Error(`Não apagou os arquivos de teste (${r.status})`);
}

export function codigo(id: string, versao = 1) {
  const prova = createHmac("sha256", process.env.LINK_SEGREDO!).update(`convite\n${id}:${versao}`).digest().subarray(0, 16);
  return Buffer.concat([Buffer.from(id.replaceAll("-", ""), "hex"), prova]).toString("base64url");
}

/** Cria um atleta fictício só para o teste e apaga tudo no fim. */
export const test = base.extend<{ atleta: { id: string; link: string; convite: string } }>({
  atleta: async ({}, usar) => {
    const whatsapp = `5500${randomInt(10_000_000, 99_999_999)}`;
    const [{ id }] = await sql`
      insert into atletas (nome_convite, whatsapp_convite) values ('Teste Automático', ${whatsapp}) returning id`;
    await usar({ id, convite: codigo(id), link: `/a/${codigo(id)}` });
    await limparArquivos(id);
    await sql`delete from atletas where id = ${id}`;
  },
});
export { expect };

export async function entrarNoPainel(page: Page) {
  await page.goto("/painel/entrar");
  await page.getByLabel("Senha da equipe").fill(process.env.PAINEL_SENHA!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Visão geral", exact: true })).toBeVisible();
}
/** A página abriu, mas antes de o React assumir o elemento o clique não faz nada. */
export const pronto = (alvo: Locator) =>
  expect.poll(() => alvo.evaluate((e) => Object.keys(e).some((k) => k.startsWith("__reactProps")))).toBe(true);

// PNG de 1 px válido, repetido até o tamanho pedido.
export const png = (bytes = 70) =>
  Buffer.concat([
    Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"),
    Buffer.alloc(Math.max(0, bytes - 70)),
  ]);
