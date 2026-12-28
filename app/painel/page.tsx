import Link from "next/link";
import { Splits } from "@/componentes/Splits";
import { urlArquivo } from "@/lib/armazenamento";
import { linkPessoal, type Atleta } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { progresso, Rascunho, type Arquivo } from "@/lib/cadastro";
import { exigirPainel } from "@/lib/painel";
import { Convidar, CopiarLink, TrocarLink } from "./controles";
import { dataHora, SITUACAO } from "./formato";

type Linha = Atleta & { arquivos: Pick<Arquivo, "id" | "categoria">[] };

export default async function Painel() {
  await exigirPainel();
  const time = (await sql`
    select a.id, a.nome_convite, a.whatsapp_convite, a.link_versao, a.situacao, a.rascunho, a.atualizado_em, a.enviado_em,
      coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'categoria', f.categoria))
        from arquivos f where f.atleta_id = a.id and f.situacao = 'pronto'), '[]'::jsonb) as arquivos
    from atletas a order by a.nome_convite`) as Linha[];
  const conta = (s: Atleta["situacao"]) => time.filter((a) => a.situacao === s).length;
  return (
    <main>
      <div className="painel-cab">
        <div>
          <h1 className="titulo">Time</h1>
          <p className="mono">{time.length} atletas · {conta("enviado")} enviados · {conta("preenchendo")} preenchendo · {conta("convidado")} sem começar</p>
        </div>
        <a className="botao contorno" href="/painel/planilha">Baixar planilha</a>
      </div>
      <table className="tabela elenco">
        <thead>
          <tr className="rotulo"><th>Atleta</th><th>Situação</th><th>Etapas</th><th>Última mudança</th><th><span className="so-leitor">Ações</span></th></tr>
        </thead>
        <tbody>
          {time.map((a) => {
            const d = Rascunho.parse(a.rascunho);
            const foto = a.arquivos.find((f) => f.categoria === "perfil");
            const link = linkPessoal(a);
            const mensagem = `Fala, ${a.nome_convite.split(" ")[0]}! Este é o seu link para o cadastro do time LETZ Hybrid Club. É só seu e salva sozinho, pode parar e voltar: ${link}\n\nLETZ BORA!`;
            const nome = d.nome || a.nome_convite;
            return (
              <tr key={a.id}>
                <td>
                  <div className="pessoa">
                    {foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="miniatura" src={urlArquivo(foto.id)} alt="" loading="lazy" />
                    ) : (
                      <span className="miniatura mono" aria-hidden="true">{nome[0]}</span>
                    )}
                    <Link href={`/painel/${a.id}`}>{nome}</Link>
                  </div>
                </td>
                <td><span className="etiqueta rotulo" data-s={a.situacao}>{SITUACAO[a.situacao]}</span></td>
                <td><Splits feitas={progresso(d, a.arquivos, a.situacao === "enviado")} /></td>
                <td className="mono dica">{a.situacao === "convidado" ? "" : dataHora(a.atualizado_em)}</td>
                <td>
                  <div className="acoes">
                    <CopiarLink link={link} />
                    {a.whatsapp_convite && (
                      <a className="texto-botao" target="_blank" rel="noreferrer" href={`https://wa.me/${a.whatsapp_convite}?text=${encodeURIComponent(mensagem)}`}>WhatsApp</a>
                    )}
                    <TrocarLink id={a.id} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!time.length && <p style={{ padding: "24px 0" }}>Nenhum convite ainda. Crie o primeiro abaixo.</p>}
      <Convidar />
    </main>
  );
}
