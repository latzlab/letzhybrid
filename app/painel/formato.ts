import { ETAPAS } from "@/lib/cadastro";

export const SITUACAO = { convidado: "Sem começar", preenchendo: "Preenchendo", enviado: "Enviado", pausado: "Pausado" } as const;
export const dataHora = (d: Date | string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(d));

/** Em que ponto do cadastro a pessoa está ou parou. */
export function ondeEsta(a: { etapa: number | null; situacao: keyof typeof SITUACAO; enviado: string | null; mudouDepois: boolean }) {
  if (a.enviado && !a.mudouDepois) return "Terminou";
  if (a.etapa === null) return "Ainda não abriu";
  return a.etapa === 0 ? "Na abertura" : `${a.etapa} · ${ETAPAS[a.etapa - 1].titulo}`;
}
