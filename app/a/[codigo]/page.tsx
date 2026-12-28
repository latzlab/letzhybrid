import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cadastro } from "@/componentes/Cadastro";
import { Capa } from "@/componentes/Capa";
import { arquivosDoAtleta, atletaDoLink, dadosDoAtleta } from "@/lib/atleta";

export const metadata: Metadata = { title: "Cadastro do time" };

export default async function Pagina({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const atleta = await atletaDoLink(codigo);
  if (!atleta) notFound();
  if (atleta.pausado_em)
    return (
      <Capa linhas={["CADASTRO", "PAUSADO."]}>
        <p className="capa-texto">A equipe pausou o seu cadastro. O que você preencheu continua guardado. Para voltar a editar, fale com a equipe.</p>
      </Capa>
    );
  return (
    <Cadastro
      convite={codigo}
      primeiroNome={atleta.nome_convite.split(" ")[0]}
      temSenha={atleta.tem_senha}
      situacao={atleta.situacao}
      enviadoEm={atleta.enviado_em ? new Date(atleta.enviado_em).toISOString() : null}
      mudouDepois={Boolean(atleta.enviado_em && new Date(atleta.atualizado_em) > new Date(atleta.enviado_em))}
      dadosIniciais={dadosDoAtleta(atleta)}
      arquivosIniciais={await arquivosDoAtleta(atleta.id)}
    />
  );
}
