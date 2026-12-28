import type { Metadata } from "next";
import { Suspense } from "react";
import { mensagemPara, verTime } from "@/lib/equipe";
import { exigirPainel } from "@/lib/painel";
import { Cabecalho } from "../Cabecalho";
import { Lista } from "../Lista";

export const metadata: Metadata = { title: "Atletas" };

export default async function Atletas() {
  await exigirPainel();
  const time = await verTime();
  return (
    <main>
      <Cabecalho titulo="Atletas" texto={`${time.length} atletas, ${time.filter((a) => a.online).length} com a página aberta agora.`} />
      <Suspense>
        <Lista time={time.map((a) => ({ ...a, mensagem: mensagemPara(a) }))} />
      </Suspense>
    </main>
  );
}
