import { Aviso } from "@/componentes/Aviso";
import { Nomes, Token } from "@/componentes/Entrada";
import { sql } from "@/lib/banco";
import { entrada } from "@/lib/entrada";

export default async function Inicio() {
  if (!(await entrada.dentro()))
    return (
      <Aviso linhas={["LETZ", "HYBRID", "CLUB"]}>
        <p className="capa-texto">Cadastro do time. Digite o token que a equipe mandou.</p>
        <Token />
      </Aviso>
    );
  // Só os nomes saem daqui, e só depois do token.
  const time = (await sql`select id, nome_convite as nome from atletas order by nome_convite`) as { id: string; nome: string }[];
  return (
    <Aviso linhas={["QUEM É", "VOCÊ?"]}>
      <p className="capa-texto">Ache o seu nome e toque nele para abrir o seu cadastro.</p>
      <Nomes time={time} />
    </Aviso>
  );
}
