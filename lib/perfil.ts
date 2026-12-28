import { dataIso, enderecoWeb, limparInstagram, type Dados, type ProvaDados } from "./cadastro";

export const HOJE = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

/** Resultados do mais novo para o mais antigo. Prova sem data fica no fim. */
export const resultados = (d: Dados) =>
  d.provas.filter((p) => p.evento.trim()).sort((a, b) => dataIso(b.data).localeCompare(dataIso(a.data)));

/** Calendário em ordem, com as que já passaram no fim, a próxima prova com data e quantos dias faltam. */
export function calendario(d: Dados, hoje = HOJE()) {
  const ordem = (p: ProvaDados) => {
    const data = dataIso(p.data);
    return !data ? "1" : data >= hoje ? `0${data}` : `2${data}`;
  };
  const provas = d.alvos.filter((p) => p.evento.trim()).sort((a, b) => ordem(a).localeCompare(ordem(b)));
  const proxima: ProvaDados | undefined = provas.find((p) => dataIso(p.data) >= hoje);
  const dias = proxima ? Math.round((Date.parse(dataIso(proxima.data)) - Date.parse(hoje)) / 86_400_000) : 0;
  return { provas, proxima, dias };
}

/** Só devolve endereços http(s) que dá para abrir. */
export function redes(d: Dados): { nome: string; texto: string; url: string }[] {
  const insta = limparInstagram(d.instagram);
  const tiktok = /tiktok\.com/i.test(d.tiktok) ? enderecoWeb(d.tiktok) : "";
  const arroba = /^@?([\w.]{2,30})$/.exec(d.tiktok.trim())?.[1];
  const curto = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return [
    { nome: "Instagram", texto: `@${insta}`, url: /^[a-z0-9._]{1,30}$/.test(insta) ? `https://www.instagram.com/${insta}/` : "" },
    { nome: "TikTok", texto: tiktok ? curto(tiktok) : `@${arroba}`, url: tiktok || (arroba ? `https://www.tiktok.com/@${arroba}` : "") },
    ...([["Strava", d.strava], ["YouTube", d.youtube], ["Site", d.site], ...d.links.map((l) => ["Link", l])] as const).map(([nome, v]) => {
      const url = enderecoWeb(v);
      return { nome, texto: curto(url), url };
    }),
  ].filter((r) => r.url);
}
