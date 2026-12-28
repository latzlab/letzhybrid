import "server-only";
import { headers } from "next/headers";
import { assinar } from "./assinatura";
import { sql } from "./banco";

export const MUITAS = "Muitas tentativas. Espere 15 minutos.";

/** Conta erros por origem (conexão ou conta) nos últimos 15 minutos. O endereço IP nunca é gravado, só um resumo dele. */
export function freio(chave: string, maximo: number) {
  const origem = assinar("origem", chave).toString("hex").slice(0, 32);
  return {
    async cheio() {
      const [{ total }] = await sql`
        select count(*)::int as total from tentativas_painel
        where origem = ${origem} and criado_em > now() - interval '15 minutes'`;
      return total >= maximo;
    },
    errou: () => sql`insert into tentativas_painel (origem) values (${origem})`,
    acertou: () => sql`delete from tentativas_painel where origem = ${origem} or criado_em < now() - interval '1 day'`,
  };
}
export async function freioDaConexao(uso: string, maximo = 8) {
  const h = await headers();
  return freio(`${uso}:${h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local"}`, maximo);
}
