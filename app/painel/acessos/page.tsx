import type { Metadata } from "next";
import Link from "next/link";
import { mascaraTelefone } from "@/lib/cadastro";
import { mensagemPara, verRespostas, type Membro } from "@/lib/equipe";
import { exigirPainel } from "@/lib/painel";
import { Abas } from "../Abas";
import { Miniatura } from "../Busca";
import { Cabecalho } from "../Cabecalho";
import { CopiarLink, Pausar, TrocarLink, ZerarSenha } from "../controles";
import { dataHora } from "../formato";

export const metadata: Metadata = { title: "Acessos" };
const VER: Record<string, (m: Membro) => boolean> = {
  "": () => true, senha: (m) => m.a.temSenha, sem: (m) => !m.a.temSenha, pausado: (m) => m.a.situacao === "pausado",
};

export default async function Acessos({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  await exigirPainel();
  const time = await verRespostas();
  const pedido = (await searchParams).ver ?? "";
  const ver = Object.hasOwn(VER, pedido) ? pedido : "";
  const n = (v: string) => time.filter(VER[v]).length;
  const lista = time.filter(VER[ver]);
  return (
    <main>
      <Cabecalho titulo="Acessos" texto="Como cada atleta entra no cadastro e no perfil." />
      <Abas base="/painel/acessos" atual={ver} opcoes={[["", "Todos", n("")], ["senha", "Com senha", n("senha")], ["sem", "Sem senha", n("sem")], ["pausado", "Pausados", n("pausado")]]} />
      <table className="tabela elenco acessos">
        <thead><tr className="rotulo"><th>Atleta</th><th>Entra com</th><th>Senha</th><th>Visto por último</th><th><span className="so-leitor">Ações</span></th></tr></thead>
        <tbody>
          {lista.map(({ a, d }) => {
            const telefone = d.telefone || (a.whatsapp ? mascaraTelefone(a.whatsapp.replace(/^55/, "")) : "");
            return (
              <tr key={a.id}>
                <td><div className="pessoa"><Miniatura nome={a.nome} foto={a.foto} /><Link href={`/painel/${a.id}`}>{a.nome}</Link></div></td>
                <td className="quebra">
                  {a.temSenha ? <>{d.email}{telefone && <span className="dica linha mono">{telefone}</span>}</> : <>Link pessoal{telefone && <span className="dica linha mono">{telefone}</span>}</>}
                </td>
                <td>
                  <span className="etiqueta rotulo" data-s={a.temSenha ? "enviado" : undefined}>{a.temSenha ? "Criada" : "Sem senha"}</span>
                  {a.situacao === "pausado" && <span className="dica linha">Acesso pausado</span>}
                </td>
                <td>{a.online ? <span className="online">Aberta agora</span> : <span className="dica">{a.visto ? dataHora(a.visto) : "Nunca abriu"}</span>}</td>
                <td>
                  <div className="acoes">
                    <CopiarLink link={a.link} />
                    {a.whatsapp && <a className="texto-botao" target="_blank" rel="noreferrer" href={`https://wa.me/${a.whatsapp}?text=${encodeURIComponent(mensagemPara(a))}`}>WhatsApp</a>}
                    <TrocarLink id={a.id} />
                    {a.temSenha && <ZerarSenha id={a.id} nome={a.nome} />}
                    <Pausar id={a.id} nome={a.nome} pausado={a.situacao === "pausado"} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!lista.length && <p className="vazio">Ninguém neste filtro.</p>}
      <p className="dica nota">Se a pessoa esqueceu a senha, copie o link e mande só para ela: ele abre sem senha, e ela cria outra. Use Zerar senha quando outra pessoa puder ter a senha ou o link. Nos dois casos, as respostas continuam salvas.</p>
    </main>
  );
}
