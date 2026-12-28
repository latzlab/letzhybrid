export const SITUACAO = { convidado: "Sem começar", preenchendo: "Preenchendo", enviado: "Enviado" } as const;
export const dataHora = (d: Date | string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(d));
