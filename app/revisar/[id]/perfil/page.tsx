import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Perfil } from "@/app/perfil/Perfil";
import { atletaPorId } from "@/lib/atleta";
import { exigirPainel } from "@/lib/painel";

export const metadata: Metadata = { title: "Perfil do atleta" };

/** O perfil que o atleta vê, aberto pela equipe. */
export default async function PerfilPelaEquipe({ params }: { params: Promise<{ id: string }> }) {
  await exigirPainel();
  const atleta = await atletaPorId((await params).id);
  if (!atleta) notFound();
  return <Perfil atleta={atleta} />;
}
