import "server-only";
import { redirect } from "next/navigation";
import { criarPorta } from "./porta";

export const { dentro: dentroDoPainel, entrar, sair } = criarPorta({
  uso: "painel", variavel: "PAINEL_SENHA", minimo: 8, incorreta: "Senha incorreta.",
});
export async function exigirPainel() {
  if (!(await dentroDoPainel())) redirect("/painel/entrar");
}
