import type { Metadata } from "next";
import Link from "next/link";
import { TAMANHOS } from "@/lib/cadastro";
import { verRespostas } from "@/lib/equipe";
import { CORTES, uniformes } from "@/lib/gestao";
import { exigirPainel } from "@/lib/painel";
import { Cabecalho } from "../Cabecalho";
import { CopiarLink } from "../controles";

export const metadata: Metadata = { title: "Uniformes" };
const Conta = ({ n }: { n: number }) => <td className="mono" data-zero={!n || undefined}>{n}</td>;
const corte = (v: string) => CORTES.find(([c]) => c === v)?.[1] ?? "";
const falta = <span className="dica">Falta</span>;

export default async function Uniformes() {
  await exigirPainel();
  const { linhas, camisetas, shorts, tenis, completos, resumo } = uniformes(await verRespostas());
  const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);
  const semCorte = linhas.filter((l) => l.camiseta && !l.corte).length;
  return (
    <main>
      <Cabecalho titulo="Uniformes" texto={`${completos} de ${linhas.length} atletas com as medidas completas.`}>
        <CopiarLink link={resumo} rotulo="Copiar resumo" />
      </Cabecalho>
      <section className="bloco">
        <header className="bloco-topo"><h2>Quantidades</h2>{completos < linhas.length && <p>Ainda faltam atletas: não feche o pedido só com estes números.</p>}</header>
        <div className="contas">
          <div className="rolar">
            <table className="tabela conta">
              <caption>Camiseta</caption>
              <thead><tr className="rotulo"><th>Corte</th>{TAMANHOS.map((t) => <th key={t}>{t}</th>)}<th>Total</th></tr></thead>
              <tbody>{camisetas.map((c) => <tr key={c.nome}><th scope="row">{c.nome}</th>{c.tamanhos.map((n, i) => <Conta key={i} n={n} />)}<Conta n={soma(c.tamanhos)} /></tr>)}</tbody>
            </table>
            {semCorte > 0 && <p className="dica">{semCorte === 1 ? "1 atleta escolheu" : `${semCorte} atletas escolheram`} o tamanho sem dizer o corte e não entra na conta.</p>}
          </div>
          <div className="rolar">
            <table className="tabela conta">
              <caption>Short</caption>
              <thead><tr className="rotulo"><th>Tamanho</th>{shorts.map(([t]) => <th key={t}>{t}</th>)}<th>Total</th></tr></thead>
              <tbody><tr><th scope="row">Quantidade</th>{shorts.map(([t, n]) => <Conta key={t} n={n} />)}<Conta n={soma(shorts.map(([, n]) => n))} /></tr></tbody>
            </table>
          </div>
          {tenis.length > 0 && (
            <div className="rolar">
              <table className="tabela conta">
                <caption>Tênis</caption>
                <thead><tr className="rotulo"><th>Número</th>{tenis.map(([t]) => <th key={t}>{t}</th>)}<th>Total</th></tr></thead>
                <tbody><tr><th scope="row">Quantidade</th>{tenis.map(([t, n]) => <Conta key={t} n={n} />)}<Conta n={soma(tenis.map(([, n]) => n))} /></tr></tbody>
              </table>
            </div>
          )}
        </div>
      </section>
      <section className="bloco">
        <header className="bloco-topo"><h2>Por atleta</h2></header>
        <div className="rolar" tabIndex={0} role="region" aria-label="Medidas por atleta">
          <table className="tabela">
            <thead><tr className="rotulo"><th>Atleta</th><th>Corte</th><th>Camiseta</th><th>Short</th><th>Tênis</th><th><span className="so-leitor">Ações</span></th></tr></thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.id}>
                  <td><Link href={`/painel/${l.id}`}>{l.nome}</Link></td>
                  <td>{corte(l.corte) || falta}</td><td>{l.camiseta || falta}</td><td>{l.short || falta}</td><td>{l.tenis || falta}</td>
                  <td><div className="acoes"><a className="texto-botao" href={`/revisar/${l.id}#etapa-3`} aria-label={`Editar medidas de ${l.nome}`}>Editar</a></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
