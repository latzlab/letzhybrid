import "server-only";
import { randomBytes, scrypt } from "node:crypto";
import { iguais } from "./assinatura";
import { codigoDoLink, dadosDoAtleta, type Atleta } from "./atleta";
import { sql } from "./banco";
import { digitos } from "./cadastro";
import { freio, freioDaConexao, MUITAS } from "./tentativas";

const resumir = (senha: string, sal: Buffer) =>
  new Promise<Buffer>((ok, falha) => scrypt(senha.normalize("NFKC"), sal, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, r) => (e ? falha(e) : ok(r))));

async function confere(senha: string, guardado: string | undefined) {
  // Sem conta, faz a mesma conta com um valor qualquer: o tempo de resposta não revela quem tem cadastro.
  const [sal, resumo] = (guardado ?? `${"0".repeat(32)}.${"0".repeat(64)}`).split(".").map((v) => Buffer.from(v, "hex"));
  return iguais(await resumir(senha, sal), resumo) && Boolean(guardado);
}

/** Cria ou troca a senha. O link pessoal muda junto, então quem tinha o antigo perde o acesso. */
export async function criarSenha(atleta: Atleta, email: string, senha: string) {
  const sal = randomBytes(16);
  const guardar = `${sal.toString("hex")}.${(await resumir(senha, sal)).toString("hex")}`;
  const [novo] = (await sql`
    update atletas set senha_hash = ${guardar}, link_versao = link_versao + 1, atualizado_em = now(),
      rascunho = ${JSON.stringify({ ...dadosDoAtleta(atleta), email })}::jsonb,
      situacao = case when situacao = 'convidado' then 'preenchendo' else situacao end
    where id = ${atleta.id} and link_versao = ${atleta.link_versao}
    returning id, link_versao`) as Pick<Atleta, "id" | "link_versao">[];
  return novo ? codigoDoLink(novo) : null;
}

/** Compara DDD e os 8 últimos números: o WhatsApp mostra alguns celulares sem o nono dígito. */
const chaveTelefone = (v: string | null) => {
  const d = digitos(v ?? "").replace(/^55(?=\d{10,11}$)/, "");
  return d.length >= 10 ? d.slice(0, 2) + d.slice(-8) : "";
};
type Conta = Pick<Atleta, "id" | "link_versao" | "whatsapp_convite"> & { senha_hash: string; email: string | null; telefone: string | null };

/** Devolve o código do link pessoal ou a mensagem de erro. `id` vem da lista de nomes; `quem` é e-mail ou WhatsApp. */
export async function login({ id, quem, senha }: { id?: string; quem?: string; senha: string }): Promise<{ codigo: string } | { erro: string }> {
  const conexao = await freioDaConexao("login", 20);
  if (await conexao.cheio()) return { erro: MUITAS };
  const contas = (await sql`
    select id, link_versao, whatsapp_convite, senha_hash, rascunho->>'email' as email, rascunho->>'telefone' as telefone
    from atletas where senha_hash is not null`) as Conta[];
  const texto = (quem ?? "").trim().toLowerCase();
  const telefone = chaveTelefone(texto);
  const possiveis = contas.filter((c) =>
    id ? c.id === id
      : texto.includes("@") ? c.email?.trim().toLowerCase() === texto
      : telefone !== "" && [c.whatsapp_convite, c.telefone].some((t) => chaveTelefone(t) === telefone),
  );
  for (const conta of possiveis.slice(0, 3)) {
    const daConta = freio(`conta:${conta.id}`, 8);
    if (await daConta.cheio()) return { erro: MUITAS };
    if (await confere(senha.slice(0, 200), conta.senha_hash)) {
      await Promise.all([daConta.acertou(), conexao.acertou()]);
      return { codigo: codigoDoLink(conta) };
    }
    await daConta.errou();
  }
  if (!possiveis.length) await confere(senha.slice(0, 200), undefined);
  await conexao.errou();
  return { erro: id ? "Senha incorreta." : "E-mail, WhatsApp ou senha não conferem." };
}
