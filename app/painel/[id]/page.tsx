import Link from "next/link";
import { notFound } from "next/navigation";
import { arquivosDoAtleta, atletaPorId } from "@/lib/atleta";
import { limparInstagram, NUMEROS, Rascunho, type ProvaDados } from "@/lib/cadastro";
import { mensagemPara, verTime } from "@/lib/equipe";
import { exigirPainel } from "@/lib/painel";
import { Convite, CopiarLink, Excluir, Pausar, Revisar, TrocarLink, ZerarSenha } from "../controles";
import { dataHora, ondeEsta, SITUACAO } from "../formato";

/** Com `completo`, mostra também os campos vazios. */
function Dados({ titulo, itens, completo }: { titulo: string; itens: [string, string, "largo"?][]; completo?: boolean }) {
  const visiveis = completo ? itens : itens.filter(([, v]) => v);
  if (!visiveis.length) return null;
  return (
    <section className="bloco">
      <header className="bloco-topo"><h2>{titulo}</h2></header>
      <dl>
        {visiveis.map(([nome, valor, largo], i) => (
          <div key={i} className={valor ? largo : undefined}><dt>{nome}</dt><dd>{valor || <span className="dica">Não preencheu</span>}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function TabelaProvas({ titulo, provas }: { titulo: string; provas: ProvaDados[] }) {
  const cheias = provas.filter((p) => p.evento);
  if (!cheias.length) return null;
  return (
    <section className="bloco">
      <header className="bloco-topo"><h2>{titulo}</h2></header>
      <div className="rolar">
        <table className="tabela">
          <thead><tr className="rotulo"><th>Data</th><th>Prova</th><th>Formato</th><th>Tempo</th><th>Geral</th><th>Idade</th><th>Resultado</th></tr></thead>
          <tbody>
            {cheias.map((p, i) => (
              <tr key={i}>
                <td className="mono">{p.data}</td>
                <td>{p.evento}{p.cidade && `, ${p.cidade}`}</td>
                <td>{[p.modalidade, p.categoria, p.parceiro && `com ${p.parceiro}`].filter(Boolean).join(" · ")}</td>
                <td className="mono">{p.tempo}</td>
                <td className="mono">{p.posicaoGeral}</td>
                <td className="mono">{p.posicaoIdade}</td>
                <td>{/^https?:\/\//.test(p.link) ? <a href={p.link} target="_blank" rel="noreferrer">Abrir</a> : p.link}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function Ficha({ params }: { params: Promise<{ id: string }> }) {
  await exigirPainel();
  const { id } = await params;
  const [[a], linha] = await Promise.all([verTime(id), atletaPorId(id)]);
  if (!a || !linha) notFound();
  const d = Rascunho.parse(linha.rascunho);
  const arquivos = await arquivosDoAtleta(a.id);
  const resto = arquivos.filter((f) => f.categoria !== "perfil");
  const editar = `/revisar/${a.id}`;
  return (
    <main className="ficha">
      <Link className="texto-botao" href="/painel/atletas">Voltar aos atletas</Link>
      <div className="ficha-topo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {a.foto && <img src={a.foto} alt="" />}
        <div>
          <h1 className="titulo">{d.apelido || a.nome}</h1>
          <p className="ficha-estado">
            <span className="etiqueta rotulo" data-s={a.situacao}>{SITUACAO[a.situacao]}</span>
            {a.revisado !== "nao" && <span className="etiqueta rotulo">{a.revisado === "sim" ? "Revisado" : "Mudou após revisão"}</span>}
            {a.online && <span className="online">Com a página aberta em {ondeEsta(a)}</span>}
          </p>
          <ul className="dica">
            {a.enviado && <li>Enviou em {dataHora(a.enviado)}.{a.mudouDepois && " Mexeu depois e ainda não enviou de novo."}</li>}
            {!a.online && (a.visto || ondeEsta(a) !== "Terminou") && <li>{a.visto ? `Visto em ${dataHora(a.visto)}${ondeEsta(a) === "Terminou" ? "" : `, em ${ondeEsta(a)}`}.` : ondeEsta(a) === "Ainda não abriu" ? "Ainda não abriu o cadastro." : `Parou em ${ondeEsta(a)}.`}</li>}
            {a.editadoEquipe && <li>A equipe editou em {dataHora(a.editadoEquipe)}.</li>}
            <li>{a.temSenha ? "Já criou a senha." : "Ainda não criou a senha."}</li>
          </ul>
        </div>
      </div>
      <div className="ficha-acoes">
        <a className="botao" href={editar}>Editar cadastro</a>
        <Revisar id={a.id} revisado={a.revisado === "sim"} />
        <a className="texto-botao" href={`${editar}/perfil`}>Ver perfil</a>
        {a.whatsapp && <a className="texto-botao" target="_blank" rel="noreferrer" href={`https://wa.me/${a.whatsapp}?text=${encodeURIComponent(mensagemPara(a))}`}>WhatsApp</a>}
        <CopiarLink link={a.link} />
        <TrocarLink id={a.id} />
        {a.temSenha && <ZerarSenha id={a.id} nome={a.nome} />}
        <Pausar id={a.id} nome={a.nome} pausado={a.situacao === "pausado"} />
        <Excluir id={a.id} nome={a.convite} />
      </div>

      <section className="bloco">
        <header className="bloco-topo">
          <h2>Andamento</h2>
          <p>{a.feitas.filter(Boolean).length} de 8 etapas completas. Toque em uma etapa para editar.</p>
        </header>
        <ol className="andamento">
          {a.etapas.map((e, i) => (
            <li key={e.titulo}>
              <a href={`${editar}#etapa-${i + 1}`} data-estado={e.estado} aria-label={`Editar etapa ${i + 1}, ${e.titulo}`}>
                <span className="andamento-topo"><span className="mono">{String(i + 1).padStart(2, "0")}</span><strong>{e.titulo}</strong></span>
                <span className="rotulo">{e.estado === "completa" ? "Completa" : e.faltam.length ? (e.estado === "vazia" ? "Vazia" : "Incompleta") : "Vazia, opcional"}</span>
                {e.detalhe && <span>{e.detalhe}</span>}
                {e.faltam.length > 0 && e.estado !== "completa" && <span className="erro">{e.faltam.length === 1 ? "Falta 1 item" : `Faltam ${e.faltam.length} itens`}</span>}
                {a.etapa === i + 1 && ondeEsta(a) !== "Terminou" && <span className="aqui rotulo">{a.online ? "Está aqui agora" : "Parou aqui"}</span>}
              </a>
              {e.faltam.length > 0 && e.estado !== "completa" && (
                <details><summary>Ver o que falta</summary><ul>{e.faltam.map((f, n) => <li key={n}>{f}</li>)}</ul></details>
              )}
            </li>
          ))}
        </ol>
      </section>

      <Dados completo titulo="Contato" itens={[
        ["Nome", d.nome], ["Nascimento", d.nascimento], ["Categoria", d.categoria], ["E-mail", d.email],
        ["WhatsApp", d.telefone], ["Instagram", d.instagram && `@${limparInstagram(d.instagram)}`],
        ["Endereço", d.rua && `${d.rua}, ${d.numero}${d.complemento ? `, ${d.complemento}` : ""}\n${d.bairro}, ${d.cidade}, ${d.uf}\nCEP ${d.cep}`],
        ["Emergência", d.emergenciaNome && `${d.emergenciaNome}${d.emergenciaRelacao ? ` (${d.emergenciaRelacao})` : ""}\n${d.emergenciaTelefone}`],
      ]} />
      <Dados completo titulo="Medidas" itens={[
        ["Altura", d.altura && `${d.altura} cm`], ["Peso", d.peso && `${d.peso} kg`], ["Corte", d.camisetaCorte],
        ["Camiseta", d.camiseta], ["Short", d.short], ["Tênis", d.tenis],
      ]} />
      <Dados completo titulo="História" itens={[
        ["Em uma frase", d.bioCurta, "largo"], ["História", d.bio, "largo"], ["Títulos e recordes", d.titulos, "largo"],
        ["Profissão", d.profissao], ["Esporte de origem", d.esporteOrigem], ["No HYROX desde", d.hyroxDesde],
        ["Treinos por semana", d.treinosSemana], ["Onde treina", d.localTreino], ["Quem treina", d.treinador],
        ["Estrutura própria", d.temEstrutura === "sim" ? [d.estruturaNome, d.estruturaCidade].filter(Boolean).join(", ") || "Sim" : d.temEstrutura === "nao" ? "Não" : ""],
      ]} />
      <TabelaProvas titulo="Provas" provas={d.provas} />
      <TabelaProvas titulo="Calendário 2027" provas={d.alvos} />
      {NUMEROS.map((g) => (
        <Dados key={g.titulo} titulo={g.titulo} itens={g.itens.map((n) => [n.rotulo, d.numeros[n.chave] ? `${d.numeros[n.chave]}${n.unidade === "kg" ? " kg" : ""}` : ""])} />
      ))}
      <Dados titulo="Redes e links" itens={[
        ["Strava", d.strava], ["TikTok", d.tiktok], ["YouTube", d.youtube], ["Site", d.site], ["Conteúdo", d.links.filter(Boolean).join("\n"), "largo"],
      ]} />
      <Dados titulo="Marcas" itens={d.parceiros.filter((p) => p.marca).map((p) => [
        p.segmento || "Parceria",
        [p.marca, p.vigencia && `até ${p.vigencia}`, { sim: "pede exclusividade", nao: "sem exclusividade", nao_sei: "exclusividade a confirmar" }[p.exclusivo]].filter(Boolean).join(", "),
      ])} />
      <Dados titulo="Autorizações" itens={[
        ["Dados do cadastro", d.autorizaDados ? "Autorizou" : "Ainda não"],
        ["Uso de imagem", { sim: "Autorizou", nao: "Não autorizou" }[d.autorizaImagem] ?? "Ainda não respondeu"],
      ]} />
      {resto.length > 0 && (
        <section className="bloco">
          <header className="bloco-topo"><h2>Arquivos</h2></header>
          <ul className="galeria">
            {resto.map((f) => (
              <li key={f.id}>
                {f.categoria === "foto" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.url} alt={f.nome} loading="lazy" />
                ) : f.categoria === "video" ? (
                  <video src={`${f.url}#t=0.1`} controls preload="metadata" playsInline aria-label={f.nome} />
                ) : null}
                <span className="anexo-pe">
                  <span className="fila-nome">{f.nome}</span>
                  <a className="texto-botao" href={`${f.url}&baixar`}>Baixar</a>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Convite id={a.id} nome={a.convite} whatsapp={(a.whatsapp ?? "").replace(/^55/, "")} />
    </main>
  );
}
