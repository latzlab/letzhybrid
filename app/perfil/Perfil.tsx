import type { CSSProperties, ReactNode } from "react";
import { Simbolo } from "@/componentes/Marca";
import { Splits } from "@/componentes/Splits";
import { arquivosDoAtleta, dadosDoAtleta, type Atleta } from "@/lib/atleta";
import { conferir, etapaParaContinuar, NUMEROS, progresso, segundos, type ProvaDados } from "@/lib/cadastro";
import { calendario, redes, resultados } from "@/lib/perfil";
import { Abertura } from "./Abertura";
import { Galeria } from "./Galeria";
import "./perfil.css";

const [PROVA, ESTACOES, CORRIDA, FORCA] = NUMEROS;
const inicial = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);
const detalhes = (p: ProvaDados) => [p.modalidade !== "HYROX" && p.modalidade, p.categoria, p.parceiro && `com ${p.parceiro}`, p.cidade].filter(Boolean).join(" · ");

/** O perfil. Com `equipe`, os links de edição abrem o formulário pelo painel. */
export async function Perfil({ atleta, codigo }: { atleta: Atleta; codigo?: string }) {
  const equipe = codigo === undefined;
  const formulario = equipe ? `/revisar/${atleta.id}` : `/a/${codigo}`;
  const d = dadosDoAtleta(atleta);
  const arquivos = await arquivosDoAtleta(atleta.id);
  const retrato = arquivos.find((a) => a.categoria === "perfil");
  const galeria = arquivos.filter((a) => a.categoria === "foto" || a.categoria === "video");

  const mudou = Boolean(atleta.enviado_em && atleta.atualizado_em > atleta.enviado_em);
  const feitas = progresso(d, arquivos, Boolean(atleta.enviado_em) && !mudou);
  const etapa = etapaParaContinuar(conferir(d, Boolean(retrato)), feitas) + 1;
  const editar = (n: number) => `${formulario}#etapa-${n}`;

  const nomes = (d.nome || atleta.nome_convite).trim().split(/\s+/);
  const linhas = d.apelido.trim() ? d.apelido.trim().split(/\s+/) : [...new Set([nomes[0], nomes[nomes.length - 1]])];
  const fatos = [
    [d.cidade, d.uf].filter(Boolean).join(", "),
    d.hyroxDesde && `HYROX desde ${d.hyroxDesde}`,
    d.treinosSemana && `${d.treinosSemana} ${d.treinosSemana === "1" ? "treino" : "treinos"} por semana`,
    d.localTreino && `Treina em ${d.localTreino}`,
    d.treinador && `Com ${d.treinador}`,
  ].filter(Boolean);
  const valor = (n: { chave: string }) => d.numeros[n.chave]?.trim() ?? "";
  const tempos = PROVA.itens.filter(valor);
  const estacoes = ESTACOES.itens.map((n) => ({ ...n, valor: valor(n), s: segundos(valor(n)) ?? 0 }));
  const maior = Math.max(...estacoes.map((e) => e.s));
  const recordes = [...CORRIDA.itens, ...FORCA.itens].filter(valor);
  const provas = resultados(d);
  const { provas: alvos, proxima, dias } = calendario(d);
  const links = redes(d);
  const marcas = d.parceiros.filter((p) => p.marca.trim());
  const extras = [["Profissão", d.profissao], ["Esporte de origem", d.esporteOrigem], ["Títulos e recordes", d.titulos]].filter(([, v]) => v.trim());

  return (
    <Abertura>
      <header className="pf-topo">
        <span className="pf-marca"><Simbolo /><span className="rotulo">LETZ Hybrid Club</span></span>
        <nav aria-label="Conta">
          <a className="texto-botao" href={editar(1)}>Editar</a>
          {equipe ? <a className="texto-botao" href={`/painel/${atleta.id}`}>Voltar à ficha</a> : <a className="texto-botao" href="/sair">Sair</a>}
        </nav>
      </header>
      <main>
        <section className="pf-abre">
          <div className="pf-retrato" data-vazio={!retrato || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {retrato ? <img src={retrato.url} alt={`Foto de ${linhas.join(" ")}`} /> : <Simbolo />}
          </div>
          <div className="pf-quem">
            <h1 className="titulo pf-nome" style={{ "--letras": Math.max(6, ...linhas.map((l) => l.length)) } as CSSProperties}>
              {linhas.map((l, i) => <span key={i}>{l} </span>)}
            </h1>
            {d.bioCurta.trim() ? <p className="pf-frase">{d.bioCurta}</p> : <p><a className="texto-botao" href={editar(4)}>Escrever uma frase sobre você</a></p>}
            {fatos.length > 0 && <ul className="pf-fatos mono">{fatos.map((f) => <li key={f}>{f}</li>)}</ul>}
          </div>
        </section>

        {!equipe && (!atleta.enviado_em || mudou) && (
          <section className="pf-falta" aria-label="Andamento do cadastro">
            <div>
              <p><strong>{mudou ? "Você mudou dados depois do envio." : "Seu cadastro ainda não foi enviado."}</strong> {feitas.filter(Boolean).length} de 8 etapas completas.</p>
              <Splits feitas={feitas} />
            </div>
            <a className="botao" href={editar(etapa)}>{etapa === 8 ? (mudou ? "Enviar de novo" : "Revisar e enviar") : `Continuar na etapa ${etapa}`}</a>
          </section>
        )}

        <section className="pf-tempos">
          <Topo titulo="HYROX" editar={tempos.length > 0 ? editar(6) : ""} />
          {tempos.length ? (
            <dl data-um={tempos.length === 1 || undefined}>
              {tempos.map((n) => <div key={n.chave}><dt>{n.rotulo}</dt><dd className="titulo">{valor(n)}</dd></div>)}
            </dl>
          ) : (
            <Vazio href={editar(6)} acao="Adicionar meu tempo">Seu melhor tempo de prova aparece aqui.</Vazio>
          )}
        </section>

        <div className="pf-corpo">
          <section>
            <Topo titulo="Estações" editar={maior > 0 ? editar(6) : ""} />
            {maior > 0 ? (
              <ol className="pf-estacoes">
                {estacoes.map((e) => (
                  <li key={e.chave} data-vazia={!e.s || undefined}>
                    <span className="pf-estacao">{e.rotulo} <span className="dica">{e.detalhe}</span></span>
                    <span className="pf-barra" aria-hidden="true">{e.s > 0 && <i style={{ width: `${(e.s / maior) * 100}%` }} />}</span>
                    <span className="mono">{e.s ? e.valor : <span className="dica">Sem tempo</span>}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <Vazio href={editar(6)} acao="Adicionar splits">Seus splits de SkiErg, sleds, remo e das outras estações aparecem aqui.</Vazio>
            )}
          </section>

          <section>
            <Topo titulo="Corrida e força" editar={recordes.length > 0 ? editar(6) : ""} />
            {recordes.length ? (
              <dl className="pf-recordes">
                {recordes.map((n) => <div key={n.chave}><dt>{n.rotulo}</dt><dd className="mono">{valor(n)}{n.unidade === "kg" && <small> kg</small>}</dd></div>)}
              </dl>
            ) : (
              <Vazio href={editar(6)} acao="Adicionar recordes">Seus recordes de 5 km a maratona, agachamento e terra aparecem aqui.</Vazio>
            )}
          </section>

          <section>
            <Topo titulo="História" editar={(d.bio.trim() || extras.length > 0) ? editar(4) : ""} />
            {d.bio.trim() || extras.length ? (
              <div className="pf-historia">
                {d.bio.trim() && <p className="pf-bio">{d.bio.trim()}</p>}
                {extras.length > 0 && <Lista itens={extras} />}
              </div>
            ) : (
              <Vazio href={editar(4)} acao="Contar minha história">De onde você veio e como chegou ao HYROX.</Vazio>
            )}
          </section>

          <section>
            <Topo titulo="Provas" editar={provas.length + alvos.length > 0 ? editar(5) : ""} />
            {proxima && (
              <div className="pf-proxima">
                <p className="titulo">{dias === 0 ? "É hoje" : dias === 1 ? "Falta 1 dia" : `Faltam ${dias} dias`}</p>
                <p><strong>{proxima.evento}</strong><br />{[proxima.data, detalhes(proxima)].filter(Boolean).join(" · ")}</p>
              </div>
            )}
            {provas.length > 0 && (
              <ul className="pf-provas">
                {provas.map((p, i) => (
                  <li key={i}>
                    <span className="mono dica">{p.data || "Sem data"}</span>
                    <span><strong>{p.evento}</strong><br /><span className="dica">{detalhes(p)}</span></span>
                    <span className="pf-resultado">
                      <span className="mono">{p.tempo}</span>
                      <span className="dica">{[p.posicaoGeral && `${p.posicaoGeral}º geral`, p.posicaoIdade && `${p.posicaoIdade}º na idade`].filter(Boolean).join(" · ")}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {alvos.length > 0 && (
              <>
                <h3>Calendário</h3>
                <ul className="pf-provas">
                  {alvos.map((p, i) => (
                    <li key={i}>
                      <span className="mono dica">{p.data || "Sem data"}</span>
                      <span><strong>{p.evento}</strong><br /><span className="dica">{detalhes(p)}</span></span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {!provas.length && !alvos.length && <Vazio href={editar(5)} acao="Adicionar provas">Seus resultados e o calendário de 2027 aparecem aqui.</Vazio>}
          </section>

          <section>
            <Topo titulo="Fotos e vídeos" editar={galeria.length > 0 ? editar(7) : ""} />
            {galeria.length ? <Galeria arquivos={galeria} /> : <Vazio href={editar(7)} acao="Enviar fotos">Suas fotos de treino e prova aparecem aqui.</Vazio>}
          </section>

          <section>
            <Topo titulo="Redes e marcas" editar={links.length + marcas.length > 0 ? editar(7) : ""} />
            {links.length > 0 && (
              <ul className="pf-links">
                {links.map((l, i) => <li key={i}><span className="dica">{l.nome}</span><a href={l.url} target="_blank" rel="noreferrer">{l.texto}</a></li>)}
              </ul>
            )}
            {marcas.length > 0 && (
              <>
                <h3>Marcas</h3>
                <Lista itens={marcas.map((m) => [m.segmento || "Parceria", [m.marca, m.vigencia && `até ${m.vigencia}`].filter(Boolean).join(", ")])} />
              </>
            )}
            {!links.length && !marcas.length && <Vazio href={editar(7)} acao="Adicionar redes">Seu Instagram, Strava e as marcas que estão com você aparecem aqui.</Vazio>}
          </section>

          <section>
            <Topo titulo="Seus dados" />
            <div className="pf-privado">
              <Grupo titulo="Contato" editar={editar(1)} itens={[
                ["Nome completo", d.nome], ["Nascimento", d.nascimento], ["Categoria", inicial(d.categoria)], ["E-mail", d.email], ["WhatsApp", d.telefone],
              ]} />
              <Grupo titulo="Endereço" editar={editar(2)} itens={[
                ["Entrega", d.rua && `${d.rua}, ${d.numero}${d.complemento && `, ${d.complemento}`}\n${[d.bairro, d.cidade, d.uf].filter(Boolean).join(", ")}\nCEP ${d.cep}`],
                ["Emergência", d.emergenciaNome && `${d.emergenciaNome}\n${d.emergenciaTelefone}`],
              ]} />
              <Grupo titulo="Uniforme" editar={editar(3)} itens={[
                ["Altura", d.altura && `${d.altura} cm`], ["Peso", d.peso && `${d.peso} kg`],
                ["Camiseta", [d.camiseta, d.camisetaCorte].filter(Boolean).join(", ")], ["Short", d.short], ["Tênis", d.tenis],
              ]} />
            </div>
          </section>
        </div>
      </main>
      <footer className="pf-pe">
        <p>{equipe ? "Você está vendo este perfil pela equipe." : "Só você e a equipe do time veem esta página."}</p>
        {!equipe && <a className="texto-botao" href={`/a/${codigo}#senha`}>{atleta.tem_senha ? "Trocar senha" : "Criar senha"}</a>}
      </footer>
    </Abertura>
  );
}

function Topo({ titulo, editar }: { titulo: string; editar?: string }) {
  return (
    <header className="pf-secao">
      <h2 className="titulo">{titulo}</h2>
      {editar && <a className="texto-botao" href={editar} aria-label={`Editar ${titulo}`}>Editar</a>}
    </header>
  );
}
function Vazio({ href, acao, children }: { href: string; acao: string; children: ReactNode }) {
  return (
    <div className="pf-vazio">
      <p>{children}</p>
      <a className="texto-botao" href={href}>{acao}</a>
    </div>
  );
}
function Grupo({ titulo, editar, itens }: { titulo: string; editar: string; itens: string[][] }) {
  return (
    <div>
      <header><h3>{titulo}</h3><a className="texto-botao" href={editar} aria-label={`Editar ${titulo}`}>Editar</a></header>
      <Lista itens={itens} />
    </div>
  );
}
function Lista({ itens }: { itens: string[][] }) {
  return (
    <dl className="pf-lista">
      {itens.map(([nome, v], i) => <div key={i}><dt>{nome}</dt><dd>{v?.trim() || <span className="dica">Não preenchido</span>}</dd></div>)}
    </dl>
  );
}
