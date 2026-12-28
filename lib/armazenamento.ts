import "server-only";
import { AwsClient } from "aws4fetch";
import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { assinar, iguais } from "./assinatura";

// Dois lugares possíveis: bucket privado compatível com S3 ou, sem ele, a pasta dados/arquivos deste computador.
const { S3_ENDPOINT, S3_BUCKET, S3_CHAVE, S3_SEGREDO, S3_REGIAO = "auto" } = process.env;
const s3 =
  S3_ENDPOINT && S3_BUCKET && S3_CHAVE && S3_SEGREDO
    ? new AwsClient({ accessKeyId: S3_CHAVE, secretAccessKey: S3_SEGREDO, region: S3_REGIAO, service: "s3" })
    : null;
export const usaDisco = !s3;
if (usaDisco && process.env.VERCEL) throw new Error("Faltam as variáveis S3_*: na Vercel os arquivos precisam de um bucket.");

const PASTA = path.join(process.cwd(), "dados", "arquivos");
const noDisco = (chave: string) => path.join(/* turbopackIgnore: true */ PASTA, chave);
const noBucket = (chave: string) => new URL(`${S3_ENDPOINT!.replace(/\/$/, "")}/${S3_BUCKET}/${chave}`);

async function endereco(metodo: "GET" | "PUT", chave: string, validade: number, extras: Record<string, string> = {}) {
  const url = noBucket(chave);
  url.searchParams.set("X-Amz-Expires", String(validade));
  for (const [k, v] of Object.entries(extras)) url.searchParams.set(k, v);
  return (await s3!.sign(url, { method: metodo, aws: { signQuery: true } })).url;
}

export const enderecoDeEnvio = (id: string, chave: string) =>
  s3 ? endereco("PUT", chave, 3 * 3600) : Promise.resolve(`/api/arquivos/${id}/enviar`);

export const enderecoDeLeitura = (chave: string, disposicao: string, tipo: string) =>
  endereco("GET", chave, 3600, { "response-content-disposition": disposicao, "response-content-type": tipo });

export async function tamanhoGravado(chave: string) {
  if (!s3) return (await stat(noDisco(chave)).catch(() => null))?.size ?? 0;
  const r = await s3.fetch(noBucket(chave), { method: "HEAD" });
  return r.ok ? Number(r.headers.get("content-length")) : 0;
}

export async function apagar(chave: string) {
  if (!s3) return rm(noDisco(chave), { force: true });
  const r = await s3.fetch(noBucket(chave), { method: "DELETE" });
  if (!r.ok && r.status !== 404) throw new Error(`O bucket recusou a exclusão (${r.status})`);
}

export async function gravarNoDisco(chave: string, corpo: ReadableStream<Uint8Array>, limite: number) {
  const destino = noDisco(chave);
  const provisorio = `${destino}.parte`;
  await mkdir(path.dirname(destino), { recursive: true });
  const arquivo = await open(provisorio, "w");
  const leitor = corpo.getReader();
  let recebido = 0;
  try {
    for (let p = await leitor.read(); !p.done; p = await leitor.read()) {
      recebido += p.value.length;
      if (recebido > limite) throw new Error("Arquivo maior do que o informado");
      await arquivo.write(p.value);
    }
    await arquivo.close();
    await rename(provisorio, destino);
  } catch (erro) {
    await leitor.cancel().catch(() => {});
    await arquivo.close().catch(() => {});
    await rm(provisorio, { force: true });
    throw erro;
  }
}

/** Entrega o arquivo do disco, com trechos (Range) para o vídeo tocar no Safari. */
export async function lerDoDisco(chave: string, pedido: Request, cabecalhos: Record<string, string>) {
  const { size } = await stat(noDisco(chave));
  const faixa = /^bytes=(\d*)-(\d*)$/.exec(pedido.headers.get("range") ?? "");
  let inicio = 0;
  let fim = size - 1;
  if (faixa && (faixa[1] || faixa[2])) {
    inicio = faixa[1] ? Number(faixa[1]) : Math.max(0, size - Number(faixa[2]));
    if (faixa[1] && faixa[2]) fim = Math.min(fim, Number(faixa[2]));
    if (inicio > fim) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  }
  const arquivo = await open(noDisco(chave));
  let posicao = inicio;
  const corpo = new ReadableStream<Uint8Array>({
    async pull(saida) {
      const parte = Buffer.alloc(Math.min(262_144, fim - posicao + 1));
      const { bytesRead } = await arquivo.read(parte, 0, parte.length, posicao);
      posicao += bytesRead;
      if (bytesRead) saida.enqueue(parte.subarray(0, bytesRead));
      if (!bytesRead || posicao > fim) {
        await arquivo.close();
        saida.close();
      }
    },
    cancel: () => arquivo.close(),
  });
  return new Response(corpo, {
    status: faixa ? 206 : 200,
    headers: {
      ...cabecalhos,
      "accept-ranges": "bytes",
      "content-length": String(fim - inicio + 1),
      ...(faixa && { "content-range": `bytes ${inicio}-${fim}/${size}` }),
    },
  });
}

// Endereço de leitura com validade, para a foto abrir em <img> sem expor o arquivo.
const DIA = 86_400_000;
const selo = (id: string, ate: string) => assinar("arquivo", `${id}:${ate}`).subarray(0, 16);
export function urlArquivo(id: string) {
  // Arredondado por dia, para o navegador reaproveitar a imagem já baixada.
  const ate = String((Math.floor(Date.now() / DIA) + 2) * DIA);
  return `/api/arquivos/${id}?ate=${ate}&selo=${selo(id, ate).toString("base64url")}`;
}
export function urlValida(id: string, ate: string, assinatura: string) {
  return Number(ate) > Date.now() && iguais(Buffer.from(assinatura, "base64url"), selo(id, ate));
}
