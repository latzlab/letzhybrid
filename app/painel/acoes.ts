"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/banco";
import { digitos } from "@/lib/cadastro";
import { entrar, exigirPainel, sair } from "@/lib/painel";

export async function acaoEntrar(_: string, formulario: FormData) {
  const erro = await entrar(String(formulario.get("senha") ?? ""));
  if (erro) return erro;
  redirect("/painel");
}
export async function acaoSair() {
  await sair();
  redirect("/painel/entrar");
}
export async function acaoConvidar(_: string, formulario: FormData) {
  await exigirPainel();
  const nome = String(formulario.get("nome") ?? "").trim().slice(0, 120);
  let whatsapp = digitos(String(formulario.get("whatsapp") ?? ""));
  if (!nome) return "Informe o nome.";
  if (whatsapp && whatsapp.length <= 11) whatsapp = `55${whatsapp}`;
  if (whatsapp && (whatsapp.length < 12 || whatsapp.length > 13)) return "Confira o WhatsApp, com DDD.";
  const criado = await sql`
    insert into atletas (nome_convite, whatsapp_convite) select ${nome}, ${whatsapp || null}
    where not exists (select 1 from atletas where whatsapp_convite = ${whatsapp || null}) returning id`;
  revalidatePath("/painel");
  return criado.length ? "" : "Já existe um convite com este WhatsApp.";
}
/** Cancela o link atual e cria outro. O que a pessoa já preencheu continua salvo. */
export async function acaoTrocarLink(id: string) {
  await exigirPainel();
  await sql`update atletas set link_versao = link_versao + 1 where id = ${id}`;
  revalidatePath("/painel");
}
