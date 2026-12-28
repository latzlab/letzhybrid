"use server";
import { redirect } from "next/navigation";
import { codigoDoLink, type Atleta } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { entrada } from "@/lib/entrada";

export async function acaoToken(_: string, formulario: FormData) {
  const erro = await entrada.entrar(String(formulario.get("token") ?? "").trim());
  if (erro) return erro;
  redirect("/");
}
/** Abre o cadastro de quem a pessoa escolheu na lista. */
export async function acaoEscolher(formulario: FormData) {
  if (!(await entrada.dentro())) redirect("/");
  const id = String(formulario.get("id") ?? "");
  const [atleta] = /^[0-9a-f-]{36}$/.test(id)
    ? ((await sql`select id, link_versao from atletas where id::text = ${id}`) as Pick<Atleta, "id" | "link_versao">[])
    : [];
  redirect(atleta ? `/a/${codigoDoLink(atleta)}` : "/");
}
