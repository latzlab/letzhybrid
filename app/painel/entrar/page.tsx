import { redirect } from "next/navigation";
import { dentroDoPainel } from "@/lib/painel";
import { Entrar } from "../controles";

export default async function PaginaEntrar() {
  if (await dentroDoPainel()) redirect("/painel");
  return (
    <main>
      <h1 className="titulo">Painel do time</h1>
      <Entrar />
    </main>
  );
}
