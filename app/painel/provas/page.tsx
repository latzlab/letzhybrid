import type { Metadata } from "next";
import Link from "next/link";
import { verRespostas } from "@/lib/equipe";
import { marcasDoTime, provasDoTime, resultadosDoTime } from "@/lib/gestao";
import { exigirPainel } from "@/lib/painel";
import { Cabecalho } from "../Cabecalho";

export const metadata: Metadata = { title: "Provas" };

export default async function Provas() {
  await exigirPainel();
  const time = await verRespostas();
  const provas = provasDoTime(time);
  const resultados = resultadosDoTime(time);
  const marcas = marcasDoTime(time).map((g) => ({ ...g, itens: g.itens.filter((i) => i.melhor) })).filter((g) => g.itens.length);
  return (
    <main>
      <Cabecalho titulo="Provas" texto="Calendário, resultados e melhores marcas que o time informou." />
      <section className="bloco">
        <header className="bloco-topo"><h2>Calendário</h2></header>
        {provas.length ? (
          <ul className="calendario">
            {provas.map((p) => (
              <li key={p.chave}>
                <div><strong className="mono">{p.data || "Sem data"}</strong>{p.dias !== null && <span className="dica linha">{p.dias === 0 ? "Hoje" : p.dias === 1 ? "Falta 1 dia" : `Faltam ${p.dias} dias`}</span>}</div>
                <div><h3>{p.evento}</h3>{p.cidade && <p className="dica">{p.cidade}</p>}</div>
                <ul>{p.quem.map((q, i) => <li key={i}><Link href={`/painel/${q.id}`}>{q.nome}</Link>{q.formato && <span className="dica"> {q.formato}</span>}</li>)}</ul>
              </li>
            ))}
          </ul>
        ) : <p className="dica">Ninguém informou as próximas provas ainda.</p>}
      </section>
      <section className="bloco">
        <header className="bloco-topo"><h2>Melhores marcas do time</h2><p>A melhor de cada número, entre quem preencheu.</p></header>
        {marcas.length ? (
          <div className="marcas">
            {marcas.map((g) => (
              <div key={g.titulo}>
                <h3>{g.titulo}</h3>
                <ul className="linhas">
                  {g.itens.map((i) => (
                    <li key={i.chave}>
                      <span>{i.rotulo} {i.detalhe && <span className="dica">{i.detalhe}</span>}<span className="linha"><Link href={`/painel/${i.melhor.id}`}>{i.melhor.nome}</Link></span></span>
                      <span className="marca-valor"><strong className="mono">{i.melhor.texto}</strong><span className="dica linha">{i.quantos === 1 ? "única marca" : `entre ${i.quantos}`}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : <p className="dica">Ninguém informou tempos ou cargas ainda.</p>}
      </section>
      <section className="bloco">
        <header className="bloco-topo"><h2>Resultados</h2></header>
        {resultados.length ? (
          <div className="rolar" tabIndex={0} role="region" aria-label="Resultados do time">
            <table className="tabela">
              <thead><tr className="rotulo"><th>Data</th><th>Atleta</th><th>Prova</th><th>Formato</th><th>Tempo</th><th>Geral</th><th>Idade</th></tr></thead>
              <tbody>
                {resultados.map((r, i) => (
                  <tr key={i}>
                    <td className="mono">{r.data}</td><td><Link href={`/painel/${r.id}`}>{r.nome}</Link></td>
                    <td>{r.evento}{r.cidade && `, ${r.cidade}`}</td><td>{r.formato}</td>
                    <td className="mono">{r.tempo}</td><td className="mono">{r.posicaoGeral}</td><td className="mono">{r.posicaoIdade}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="dica">Ninguém informou resultados ainda.</p>}
      </section>
    </main>
  );
}
