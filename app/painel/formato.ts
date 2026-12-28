import { ETAPAS } from "@/lib/cadastro";

export const SITUACAO = { convidado: "Sem começar", preenchendo: "Preenchendo", enviado: "Enviado", pausado: "Pausado" } as const;
export const dataHora = (d: Date | string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(d));

/** "agora", "há 12 min", "há 3 h", "há 2 dias". Usar só no servidor. */
export function haQuanto(iso: string, agora = Date.now()) {
  const min = Math.floor((agora - Date.parse(iso)) / 60_000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  if (min < 1440) return `há ${Math.floor(min / 60)} h`;
  const dias = Math.floor(min / 1440);
  return `há ${dias} ${dias === 1 ? "dia" : "dias"}`;
}

/** Em que ponto do cadastro a pessoa está ou parou. */
export function ondeEsta(a: { etapa: number | null; situacao: keyof typeof SITUACAO; enviado: string | null; mudouDepois: boolean }) {
  if (a.enviado && !a.mudouDepois) return "Terminou";
  if (a.etapa === null) return "Ainda não abriu";
  return a.etapa === 0 ? "Na abertura" : `${a.etapa} · ${ETAPAS[a.etapa - 1].titulo}`;
}
