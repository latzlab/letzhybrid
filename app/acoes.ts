"use server";
import { redirect } from "next/navigation";
import { login } from "@/lib/acesso";
import { atletaDoLink, codigoDoLink, type Atleta } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { nomeSimples } from "@/lib/cadastro";
import { entrada } from "@/lib/entrada";
import { lembrarAtleta } from "@/lib/sessao";
import { freioDaConexao } from "@/lib/tentativas";

type Aberto = Pick<Atleta, "id" | "link_versao">;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function acaoToken(_: string, formulario: FormData) {
  const erro = await entrada.entrar(String(formulario.get("token") ?? "").trim());
  if (erro) return erro;
  redirect("/");
}
/** Abre o cadastro escolhido na lista. Quem já criou senha só entra pelo login. */
export async function acaoEscolher(formulario: FormData) {
  if (!(await entrada.dentro())) redirect("/");
  const id = String(formulario.get("id") ?? "");
  const [atleta] = UUID.test(id)
    ? ((await sql`select id, link_versao from atletas where id = ${id} and senha_hash is null`) as Aberto[])
    : [];
  redirect(atleta ? `/a/${codigoDoLink(atleta)}` : "/");
}
/** Cria o cadastro de quem não estava na lista. */
export async function acaoCriar(_: string, formulario: FormData) {
  if (!(await entrada.dentro())) redirect("/");
  const nome = String(formulario.get("nome") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!/\p{L}.*\p{L}/u.test(nome)) return "Digite o seu nome.";
  const novos = await freioDaConexao("criar", 10);
  if (await novos.cheio()) return "Muitos cadastros novos desta conexão. Espere 15 minutos.";
  const time = (await sql`select nome_convite as nome from atletas`) as { nome: string }[];
  if (time.some((a) => nomeSimples(a.nome) === nomeSimples(nome))) return "Este nome já está na lista. Toque nele ou escreva o nome completo.";
  const [atleta] = (await sql`insert into atletas (nome_convite) values (${nome}) returning id, link_versao`) as Aberto[];
  await novos.errou(); // conta como uso, para ninguém encher a base
  redirect(`/a/${codigoDoLink(atleta)}`);
}
export async function acaoLogin(_: { erro: string; quem: string }, formulario: FormData) {
  const id = String(formulario.get("id") ?? "");
  const quem = String(formulario.get("quem") ?? "").slice(0, 160);
  if (id && !(UUID.test(id) && (await entrada.dentro()))) redirect("/");
  const r = await login({ id: id || undefined, quem, senha: String(formulario.get("senha") ?? "") });
  if ("erro" in r) return { erro: r.erro, quem };
  await lembrarAtleta(r.codigo);
  // Quem já enviou cai no perfil. Quem ainda não terminou continua o cadastro.
  const atleta = await atletaDoLink(r.codigo);
  redirect(atleta?.enviado_em && !atleta.pausado_em ? "/perfil" : `/a/${r.codigo}`);
}
