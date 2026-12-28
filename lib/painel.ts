import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { assinar, iguais } from "./assinatura";
import { sql } from "./banco";

const COOKIE = "lhc_painel";
const HORAS = 12;
const senha = () => process.env.PAINEL_SENHA ?? "";
// A senha entra na assinatura: trocar a senha derruba as sessões abertas.
const selo = (ate: string) => assinar("painel", `${ate}:${senha()}`).toString("base64url");
const resumo = (v: string) => createHash("sha256").update(v).digest();

export async function dentroDoPainel() {
  const [ate, assinatura] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!ate || !assinatura || senha().length < 8 || Number(ate) < Date.now()) return false;
  return iguais(Buffer.from(assinatura), Buffer.from(selo(ate)));
}
export async function exigirPainel() {
  if (!(await dentroDoPainel())) redirect("/painel/entrar");
}

/** Devolve a mensagem de erro, ou vazio quando entrou. */
export async function entrar(tentativa: string) {
  if (senha().length < 8) return "Falta configurar a senha do painel no servidor.";
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const origem = assinar("origem", ip).toString("hex").slice(0, 32);
  const [{ total }] = await sql`
    select count(*)::int as total from tentativas_painel
    where origem = ${origem} and criado_em > now() - interval '15 minutes'`;
  if (total >= 8) return "Muitas tentativas. Espere 15 minutos.";
  if (!iguais(resumo(tentativa), resumo(senha()))) {
    await sql`insert into tentativas_painel (origem) values (${origem})`;
    return "Senha incorreta.";
  }
  await sql`delete from tentativas_painel where origem = ${origem} or criado_em < now() - interval '1 day'`;
  const ate = String(Date.now() + HORAS * 3_600_000);
  (await cookies()).set(COOKIE, `${ate}.${selo(ate)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost"),
    path: "/",
    maxAge: HORAS * 3600,
  });
  return "";
}
export async function sair() {
  (await cookies()).delete(COOKIE);
}
