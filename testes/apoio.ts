import { test as base } from "@playwright/test";
import { neon } from "@neondatabase/serverless";
import { createHmac, randomInt } from "node:crypto";
import { rm } from "node:fs/promises";

if (process.env.BANCO_AMBIENTE === "producao") throw new Error("Os testes não rodam no banco de produção.");
export const sql = neon(process.env.DATABASE_URL!);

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
    await sql`delete from atletas where id = ${id}`;
    await rm(`dados/arquivos/atletas/${id}`, { recursive: true, force: true });
  },
});
export { expect } from "@playwright/test";

// PNG de 1 px válido, repetido até o tamanho pedido.
export const png = (bytes = 70) =>
  Buffer.concat([
    Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"),
    Buffer.alloc(Math.max(0, bytes - 70)),
  ]);
