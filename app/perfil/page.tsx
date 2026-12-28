import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { atletaDaSessao } from "@/lib/sessao";
import { Perfil } from "./Perfil";

export const metadata: Metadata = { title: "Meu perfil" };

export default async function MeuPerfil() {
  const sessao = await atletaDaSessao();
  if (!sessao) redirect("/");
  return <Perfil atleta={sessao.atleta} codigo={sessao.codigo} />;
}
