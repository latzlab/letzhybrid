"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apagarPasta } from "@/lib/armazenamento";
import { atletaPorId } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { digitos, nomeSimples } from "@/lib/cadastro";
import { entrar, exigirPainel, sair } from "@/lib/painel";

/** Com o 55 na frente. null quando vazio, undefined quando não dá para usar. */
function lerWhatsapp(formulario: FormData): string | null | undefined {
  const d = digitos(String(formulario.get("whatsapp") ?? ""));
  if (!d) return null;
  const completo = d.length <= 11 ? `55${d}` : d;
  return completo.length === 12 || completo.length === 13 ? completo : undefined;
}
export async function acaoEntrar(_: string, formulario: FormData) {
  const erro = await entrar(String(formulario.get("senha") ?? ""));
  if (erro) return erro;
  revalidatePath("/painel", "layout");
  redirect("/painel");
}
export async function acaoSair() {
  await sair();
  revalidatePath("/painel", "layout");
  redirect("/painel/entrar");
}
export async function acaoConvidar(_: string, formulario: FormData) {
  await exigirPainel();
  const nome = String(formulario.get("nome") ?? "").trim().slice(0, 120);
  const whatsapp = lerWhatsapp(formulario);
  if (!nome) return "Informe o nome.";
  if (whatsapp === undefined) return "Confira o WhatsApp, com DDD.";
  const criado = await sql`
    insert into atletas (nome_convite, whatsapp_convite) select ${nome}, ${whatsapp}
    where not exists (select 1 from atletas where whatsapp_convite = ${whatsapp}) returning id`;
  if (!criado.length) return "Já existe um convite com este WhatsApp.";
  revalidatePath("/painel", "layout");
  redirect(`/painel/${criado[0].id}`);
}
/** Muda o nome da lista e o WhatsApp do convite. */
export async function acaoConvite(_: string, formulario: FormData) {
  await exigirPainel();
  const id = String(formulario.get("id") ?? "");
  const nome = String(formulario.get("nome") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const whatsapp = lerWhatsapp(formulario);
  if (!nome) return "Informe o nome.";
  if (whatsapp === undefined) return "Confira o WhatsApp, com DDD.";
  const [outro] = await sql`select 1 from atletas where whatsapp_convite = ${whatsapp} and id::text <> ${id}`;
  if (outro) return "Outro atleta já usa este WhatsApp.";
  await sql`update atletas set nome_convite = ${nome}, whatsapp_convite = ${whatsapp} where id::text = ${id}`;
  revalidatePath("/painel", "layout");
  return "Salvo.";
}
/** Cancela o link atual e cria outro. O que a pessoa já preencheu continua salvo. */
export async function acaoTrocarLink(id: string) {
  await exigirPainel();
  await sql`update atletas set link_versao = link_versao + 1 where id = ${id}`;
  revalidatePath("/painel", "layout");
}
/** Apaga a senha e troca o link: a pessoa recebe o link novo e cria outra senha. As respostas ficam. */
export async function acaoZerarSenha(id: string) {
  await exigirPainel();
  await sql`update atletas set senha_hash = null, link_versao = link_versao + 1 where id::text = ${id}`;
  revalidatePath("/painel", "layout");
}
/** Pausado, o atleta não abre nem altera o cadastro. Nada é apagado. */
export async function acaoPausar(id: string, pausar: boolean) {
  await exigirPainel();
  await sql`update atletas set pausado_em = case when ${pausar} then coalesce(pausado_em, now()) end where id::text = ${id}`;
  revalidatePath("/painel", "layout");
}
export async function acaoRevisar(id: string, revisado: boolean) {
  await exigirPainel();
  await sql`update atletas set revisado_em = case when ${revisado} then now() end where id::text = ${id}`;
  revalidatePath("/painel", "layout");
}
/** Apaga de vez o cadastro, as respostas e os arquivos. Exige o nome digitado. */
export async function acaoExcluir(_: string, formulario: FormData) {
  await exigirPainel();
  const atleta = await atletaPorId(String(formulario.get("id") ?? ""));
  if (!atleta) redirect("/painel/atletas");
  if (nomeSimples(String(formulario.get("confirma") ?? "")) !== nomeSimples(atleta.nome_convite)) return "O nome digitado não confere.";
  // Pausar antes impede um envio novo no meio da exclusão.
  await sql`update atletas set pausado_em = coalesce(pausado_em, now()) where id = ${atleta.id}`;
  try {
    await apagarPasta(atleta.id);
  } catch {
    return "Não deu para apagar os arquivos agora. O cadastro ficou pausado e nada mais foi apagado. Tente de novo.";
  }
  await sql`delete from atletas where id = ${atleta.id}`;
  revalidatePath("/painel", "layout");
  redirect("/painel/atletas");
}
