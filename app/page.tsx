import { Capa } from "@/componentes/Capa";
import { Entrada, type Nome } from "@/componentes/Entrada";
import { sql } from "@/lib/banco";
import { entrada } from "@/lib/entrada";

export default async function Inicio() {
  // Os nomes só saem do servidor depois do token.
  const time = (await entrada.dentro())
    ? ((await sql`select id, nome_convite as nome, senha_hash is not null as tem_senha from atletas order by nome_convite`) as Nome[])
    : null;
  return (
    <Capa linhas={time ? ["QUEM É", "VOCÊ?"] : ["LETZ", "HYBRID", "CLUB"]} topo="Cadastro do time">
      <Entrada time={time} />
    </Capa>
  );
}
