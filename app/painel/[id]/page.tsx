import { notFound } from "next/navigation";
import { arquivosDoAtleta, type Atleta } from "@/lib/atleta";
import { sql } from "@/lib/banco";
import { limparInstagram, NUMEROS, Rascunho, type ProvaDados } from "@/lib/cadastro";
import { exigirPainel } from "@/lib/painel";
import { dataHora, SITUACAO } from "../formato";

function Dados({ titulo, itens }: { titulo: string; itens: [string, string, "largo"?][] }) {
  const cheios = itens.filter(([, v]) => v);
  if (!cheios.length) return null;
  return (
    <section className="bloco">
      <header className="bloco-topo"><h2>{titulo}</h2></header>
      <dl>
        {cheios.map(([nome, valor, largo]) => (
          <div key={nome} className={largo}><dt>{nome}</dt><dd>{valor}</dd></div>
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
  const [a] = (await sql`
    select id, nome_convite, situacao, rascunho, atualizado_em, enviado_em from atletas where id::text = ${id}`) as Atleta[];
  if (!a) notFound();
  const d = Rascunho.parse(a.rascunho);
  const arquivos = await arquivosDoAtleta(a.id);
  const foto = arquivos.find((f) => f.categoria === "perfil");
  const resto = arquivos.filter((f) => f.categoria !== "perfil");
  const mudou = a.enviado_em && new Date(a.atualizado_em) > new Date(a.enviado_em);
  return (
    <main className="ficha">
      <div className="ficha-topo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {foto && <img src={foto.url} alt="" />}
        <div>
          <h1 className="titulo">{d.apelido || d.nome || a.nome_convite}</h1>
          <p style={{ marginTop: 14 }}>
            <span className="etiqueta rotulo" data-s={a.situacao}>{SITUACAO[a.situacao]}</span>{" "}
            <span className="dica">
              {a.enviado_em ? `em ${dataHora(a.enviado_em)}` : ""}
              {mudou ? `. Mexeu depois, em ${dataHora(a.atualizado_em)}, e ainda não enviou de novo.` : ""}
            </span>
          </p>
        </div>
      </div>
      <Dados titulo="Contato" itens={[
        ["Nome", d.nome], ["Nascimento", d.nascimento], ["Categoria", d.categoria], ["E-mail", d.email],
        ["WhatsApp", d.telefone], ["Instagram", d.instagram && `@${limparInstagram(d.instagram)}`],
        ["Endereço", d.rua && `${d.rua}, ${d.numero}${d.complemento ? `, ${d.complemento}` : ""}\n${d.bairro}, ${d.cidade}, ${d.uf}\nCEP ${d.cep}`],
        ["Emergência", d.emergenciaNome && `${d.emergenciaNome}${d.emergenciaRelacao ? ` (${d.emergenciaRelacao})` : ""}\n${d.emergenciaTelefone}`],
      ]} />
      <Dados titulo="Medidas" itens={[
        ["Altura", d.altura && `${d.altura} cm`], ["Peso", d.peso && `${d.peso} kg`], ["Corte", d.camisetaCorte],
        ["Camiseta", d.camiseta], ["Short", d.short], ["Tênis", d.tenis],
      ]} />
      <Dados titulo="História" itens={[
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
    </main>
  );
}
