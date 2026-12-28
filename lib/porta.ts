import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { assinar, iguais } from "./assinatura";
import { freioDaConexao, MUITAS } from "./tentativas";

const HORAS = 12;
const resumo = (v: string) => createHash("sha256").update(v).digest();

type Opcoes = { uso: string; variavel: string; minimo: number; incorreta: string };

/** Entrada por um segredo compartilhado. Cada porta tem cookie, assinatura e contagem de erros próprios. */
export function criarPorta({ uso, variavel, minimo, incorreta }: Opcoes) {
  const cookie = `lhc_${uso}`;
  const segredo = () => process.env[variavel] ?? "";
  // O segredo entra na assinatura: trocar o segredo derruba as sessões abertas.
  const selo = (ate: string) => assinar(uso, `${ate}:${segredo()}`).toString("base64url");

  async function dentro() {
    const [ate, assinatura] = ((await cookies()).get(cookie)?.value ?? "").split(".");
    if (!ate || !assinatura || segredo().length < minimo || !(Number(ate) > Date.now())) return false;
    return iguais(Buffer.from(assinatura), Buffer.from(selo(ate)));
  }

  /** Devolve a mensagem de erro, ou vazio quando entrou. */
  async function entrar(tentativa: string) {
    if (segredo().length < minimo) return `Falta configurar ${variavel} no servidor.`;
    const conexao = await freioDaConexao(uso);
    if (await conexao.cheio()) return MUITAS;
    if (!iguais(resumo(tentativa), resumo(segredo()))) {
      await conexao.errou();
      return incorreta;
    }
    await conexao.acertou();
    const ate = String(Date.now() + HORAS * 3_600_000);
    (await cookies()).set(cookie, `${ate}.${selo(ate)}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost"),
      path: "/",
      maxAge: HORAS * 3600,
    });
    return "";
  }
  const sair = async () => void (await cookies()).delete(cookie);
  return { dentro, entrar, sair };
}
