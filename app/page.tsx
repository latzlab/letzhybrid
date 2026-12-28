import { Aviso } from "@/componentes/Aviso";

export default function Inicio() {
  return (
    <Aviso linhas={["LETZ", "HYBRID", "CLUB"]}>
      <p className="capa-texto">O cadastro do time abre pelo link pessoal que a equipe manda para cada atleta.</p>
    </Aviso>
  );
}
