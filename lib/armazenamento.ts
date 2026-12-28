import "server-only";
import { assinar, iguais } from "./assinatura";

// Fotos e vídeos ficam em um bucket privado do Supabase. A chave secreta só existe no servidor.
const { SUPABASE_URL, SUPABASE_CHAVE_SECRETA, SUPABASE_BUCKET } = process.env;

async function storage(metodo: string, caminho: string, corpo?: object) {
  if (!SUPABASE_URL || !SUPABASE_CHAVE_SECRETA || !SUPABASE_BUCKET) throw new Error("Faltam as variáveis SUPABASE_*");
  return fetch(`${SUPABASE_URL}/storage/v1/object/${caminho}`, {
    method: metodo,
    cache: "no-store",
    headers: {
      apikey: SUPABASE_CHAVE_SECRETA,
      authorization: `Bearer ${SUPABASE_CHAVE_SECRETA}`,
      ...(corpo && { "content-type": "application/json" }),
    },
    body: corpo && JSON.stringify(corpo),
  });
}
async function assinado(resposta: Response, campo: "url" | "signedURL") {
  if (!resposta.ok) throw new Error(`Storage recusou o pedido (${resposta.status})`);
  return `${SUPABASE_URL}/storage/v1${(await resposta.json())[campo]}`;
}

/** Endereço que aceita um único envio, direto do navegador. Vale por 2 horas. */
export const enderecoDeEnvio = async (chave: string) =>
  assinado(await storage("POST", `upload/sign/${SUPABASE_BUCKET}/${chave}`, {}), "url");

export async function enderecoDeLeitura(chave: string, baixarComo?: string) {
  const url = await assinado(await storage("POST", `sign/${SUPABASE_BUCKET}/${chave}`, { expiresIn: 3600 }), "signedURL");
  return baixarComo ? `${url}&download=${encodeURIComponent(baixarComo)}` : url;
}

export async function tamanhoGravado(chave: string) {
  const r = await storage("GET", `info/${SUPABASE_BUCKET}/${chave}`);
  if (!r.ok) return 0;
  const info = await r.json();
  return Number(info.size ?? info.metadata?.size ?? 0);
}

export async function apagar(chaves: string[]) {
  if (!chaves.length) return;
  const r = await storage("DELETE", SUPABASE_BUCKET!, { prefixes: chaves });
  if (!r.ok) throw new Error(`Storage recusou a exclusão (${r.status})`);
}

/** Apaga tudo o que o atleta enviou, inclusive envio que ficou pela metade. */
export async function apagarPasta(atletaId: string) {
  const pasta = `atletas/${atletaId}/`;
  for (;;) {
    const r = await storage("POST", `list/${SUPABASE_BUCKET}`, { prefix: pasta, limit: 500 });
    if (!r.ok) throw new Error(`Storage recusou a lista (${r.status})`);
    const nomes = ((await r.json()) as { name: string }[]).map((o) => pasta + o.name);
    if (!nomes.length) return;
    await apagar(nomes);
  }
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
