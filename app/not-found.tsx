import { Capa } from "@/componentes/Capa";

export default function NaoEncontrada() {
  return (
    <Capa linhas={["LINK", "FORA", "DA PISTA."]}>
      <p className="capa-texto">Este endereço não existe ou foi trocado. Se você já criou a sua senha, entre pela página inicial.</p>
      <a className="botao" href="/">Ir para a página inicial</a>
    </Capa>
  );
}
