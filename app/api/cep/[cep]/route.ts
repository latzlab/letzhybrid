import { atletaDaRequisicao } from "@/lib/atleta";
import { erro, LINK_INVALIDO } from "@/lib/resposta";

type Endereco = { rua: string; bairro: string; cidade: string; uf: string };

async function buscar(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`CEP: ${r.status}`);
  return r.json();
}
async function viaCep(cep: string): Promise<Endereco | null> {
  const d = await buscar(`https://viacep.com.br/ws/${cep}/json/`);
  return d && !d.erro ? { rua: d.logradouro, bairro: d.bairro, cidade: d.localidade, uf: d.uf } : null;
}
async function brasilApi(cep: string): Promise<Endereco | null> {
  const d = await buscar(`https://brasilapi.com.br/api/cep/v1/${cep}`);
  return d ? { rua: d.street ?? "", bairro: d.neighborhood ?? "", cidade: d.city, uf: d.state } : null;
}

/** Vale o ViaCEP. A BrasilAPI só entra se ele estiver fora do ar, porque inventa endereço para CEP que não existe. */
export async function GET(pedido: Request, { params }: { params: Promise<{ cep: string }> }) {
  if (!(await atletaDaRequisicao(pedido))) return erro(LINK_INVALIDO, 401);
  const { cep } = await params;
  if (!/^\d{8}$/.test(cep)) return erro("O CEP tem 8 números.");
  try {
    const achado = await viaCep(cep).catch(() => brasilApi(cep));
    return achado ? Response.json(achado) : erro("CEP não encontrado. Confira ou preencha o endereço à mão.", 404);
  } catch {
    return erro("A busca de CEP está fora do ar. Preencha o endereço à mão.", 503);
  }
}
