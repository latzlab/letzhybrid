import { redirect } from "next/navigation";
import { atletaDoLink } from "@/lib/atleta";
import { lembrarAtleta } from "@/lib/sessao";

/** Do link pessoal para o perfil: guarda a sessão e tira o código do endereço. */
export async function GET(_: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const atleta = await atletaDoLink(codigo);
  if (!atleta || atleta.pausado_em) redirect(`/a/${encodeURIComponent(codigo)}`);
  await lembrarAtleta(codigo);
  redirect("/perfil");
}
