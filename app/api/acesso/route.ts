import { criarSenha } from "@/lib/acesso";
import { atletaDaRequisicao } from "@/lib/atleta";
import { recusaAcesso } from "@/lib/cadastro";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

/** Cria ou troca a senha do atleta. Devolve o novo código do link pessoal. */
export async function POST(pedido: Request) {
  const atleta = await atletaDaRequisicao(pedido);
  if (!atleta) return erro(LINK_INVALIDO, 401);
  if (atleta.equipe) return erro("Só o atleta cria a própria senha.", 403);
  const corpo = await pedido.json().catch(() => null);
  const email = String(corpo?.email ?? "").trim().toLowerCase();
  const senha = String(corpo?.senha ?? "");
  const recusa = recusaAcesso(email, senha);
  if (recusa) return erro(recusa);
  const convite = await criarSenha(atleta, email, senha);
  return convite ? Response.json({ convite }) : erro(LINK_INVALIDO, 401);
}
