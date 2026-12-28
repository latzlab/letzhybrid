import { Aviso } from "@/componentes/Aviso";

export default function NaoEncontrada() {
  return (
    <Aviso linhas={["LINK", "FORA", "DA PISTA."]}>
      <p className="capa-texto">Este endereço não existe ou foi trocado. Peça um link novo para a equipe.</p>
    </Aviso>
  );
}
