"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Splits } from "@/componentes/Splits";
import { ETAPAS, nomeSimples } from "@/lib/cadastro";
import type { NoPainel } from "@/lib/equipe";
import { CopiarLink, Pausar } from "./controles";
import { dataHora, ondeEsta, SITUACAO } from "./formato";

type Item = NoPainel & { mensagem: string };
type Situacao = keyof typeof SITUACAO;
const ORDENS = { nome: "Nome", recente: "Mexeu por último", completo: "Mais completo", vazio: "Menos completo" } as const;

/** Os filtros ficam no endereço: voltar da ficha mantém a lista como estava. */
export function Lista({ time }: { time: Item[] }) {
  const filtros = useSearchParams();
  const ler = (nome: string) => filtros.get(nome) ?? "";
  const mudar = (nome: string, valor: string) => {
    // Lê do endereço, e não da última tela desenhada: dois filtros seguidos não se apagam.
    const novo = new URLSearchParams(location.search);
    if (valor) novo.set(nome, valor);
    else novo.delete(nome);
    window.history.replaceState(null, "", novo.size ? `?${novo}` : location.pathname);
  };
  const [busca, situacao, etapa, falta, revisao, ordem] = ["busca", "situacao", "etapa", "falta", "revisao", "ordem"].map(ler);
  const partes = nomeSimples(busca).split(" ");
  const feitas = (a: Item) => a.feitas.filter(Boolean).length;
  const semSituacao = time.filter(
    (a) =>
      partes.every((p) => nomeSimples(`${a.nome} ${a.convite}`).includes(p)) &&
      (!etapa || (a.etapa === Number(etapa) && ondeEsta(a) !== "Terminou")) &&
      (!falta || !a.feitas[Number(falta) - 1]) &&
      (!revisao || (revisao === "sim") === (a.revisado === "sim")),
  );
  const lista = semSituacao
    .filter((a) => !situacao || a.situacao === situacao)
    .sort((a, b) =>
      ordem === "recente" ? (b.mudanca ?? "").localeCompare(a.mudanca ?? "")
        : ordem === "completo" ? feitas(b) - feitas(a)
        : ordem === "vazio" ? feitas(a) - feitas(b)
        : a.nome.localeCompare(b.nome, "pt-BR"),
    );
  const filtrando = [busca, situacao, etapa, falta, revisao].some(Boolean);
  const escolha = (nome: string, rotulo: string, todas: string, opcoes: (readonly [string, string])[]) => (
    <div className="campo">
      <label htmlFor={`f-${nome}`}>{rotulo}</label>
      <div className="caixa">
        <select id={`f-${nome}`} value={ler(nome)} onChange={(e) => mudar(nome, e.target.value)}>
          {todas && <option value="">{todas}</option>}
          {opcoes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </div>
    </div>
  );
  const etapas = ETAPAS.map((e, i) => [String(i + 1), `${i + 1} · ${e.titulo}`] as const);
  return (
    <>
      <div className="situacoes" role="group" aria-label="Situação">
        {(["", "convidado", "preenchendo", "enviado", "pausado"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={situacao === s} onClick={() => mudar("situacao", s)}>
            {s ? SITUACAO[s as Situacao] : "Todos"} <span className="mono">{s ? semSituacao.filter((a) => a.situacao === s).length : semSituacao.length}</span>
          </button>
        ))}
      </div>
      <div className="filtros">
        <div className="campo">
          <label htmlFor="f-busca">Buscar nome</label>
          <div className="caixa"><input id="f-busca" type="search" autoComplete="off" value={busca} onChange={(e) => mudar("busca", e.target.value)} /></div>
        </div>
        {escolha("etapa", "Está na etapa", "Qualquer", etapas)}
        {escolha("falta", "Falta completar", "Qualquer", etapas)}
        {escolha("revisao", "Revisão", "Todas", [["nao", "A revisar"], ["sim", "Revisados"]])}
        {escolha("ordem", "Ordem", "", Object.entries(ORDENS).map(([v, t]) => [v === "nome" ? "" : v, t] as const))}
      </div>
      <table className="tabela elenco">
        <thead>
          <tr className="rotulo"><th>Atleta</th><th>Situação</th><th>Etapas</th><th>Onde está</th><th>Última mudança</th><th><span className="so-leitor">Ações</span></th></tr>
        </thead>
        <tbody>
          {lista.map((a) => (
            <tr key={a.id}>
              <td>
                <div className="pessoa">
                  {a.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="miniatura" src={a.foto} alt="" loading="lazy" />
                  ) : (
                    <span className="miniatura mono" aria-hidden="true">{a.nome[0]}</span>
                  )}
                  <Link href={`/painel/${a.id}`}>{a.nome}</Link>
                </div>
              </td>
              <td>
                <span className="etiqueta rotulo" data-s={a.situacao}>{SITUACAO[a.situacao]}</span>
                {a.revisado === "sim" && <span className="dica linha">Revisado</span>}
                {a.revisado === "mudou" && <span className="dica linha">Mudou após revisão</span>}
              </td>
              <td><Splits feitas={a.feitas} /><span className="dica linha mono">{feitas(a)} de 8</span></td>
              <td>
                {ondeEsta(a)}
                {a.online ? <span className="linha online">Com a página aberta</span> : a.visto && <span className="dica linha">Visto em {dataHora(a.visto)}</span>}
              </td>
              <td className="mono dica">{a.mudanca ? dataHora(a.mudanca) : ""}</td>
              <td>
                <div className="acoes">
                  <Link className="texto-botao" href={`/painel/${a.id}`}>Ver</Link>
                  <a className="texto-botao" href={`/revisar/${a.id}`}>Editar</a>
                  {a.whatsapp && <a className="texto-botao" target="_blank" rel="noreferrer" href={`https://wa.me/${a.whatsapp}?text=${encodeURIComponent(a.mensagem)}`}>WhatsApp</a>}
                  <CopiarLink link={a.link} />
                  <Pausar id={a.id} nome={a.nome} pausado={a.situacao === "pausado"} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!lista.length && (
        <p style={{ padding: "24px 0" }}>
          {time.length ? "Ninguém com estes filtros." : "Nenhum convite ainda. Crie o primeiro em Novo atleta."}
        </p>
      )}
      {filtrando && <button type="button" className="texto-botao" onClick={() => window.history.replaceState(null, "", location.pathname)}>Limpar filtros</button>}
    </>
  );
}
