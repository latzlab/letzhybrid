import "server-only";
import { cookies } from "next/headers";
import { atletaDoLink } from "./atleta";

// O perfil abre em /perfil, sem o código do link no endereço: mostrar a página para alguém não entrega a edição.
// O cookie guarda o mesmo código, que deixa de valer quando a senha muda ou a equipe troca o link.
const COOKIE = "lhc_atleta";
const DIAS = 30;

export async function lembrarAtleta(codigo: string) {
  (await cookies()).set(COOKIE, codigo, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://localhost"),
    path: "/",
    maxAge: DIAS * 86_400,
  });
}
export const esquecerAtleta = async () => void (await cookies()).delete(COOKIE);

/** O atleta desta sessão. null quando não entrou, o acesso mudou ou o cadastro está pausado. */
export async function atletaDaSessao() {
  const codigo = (await cookies()).get(COOKIE)?.value ?? "";
  const atleta = await atletaDoLink(codigo);
  return atleta && !atleta.pausado_em ? { codigo, atleta } : null;
}
