import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ETAPAS } from "@/lib/cadastro";
import { mensagemPara, verRespostas } from "@/lib/equipe";
import { precisaDeVoce, provasDoTime, uniformes } from "@/lib/gestao";
import { exigirPainel } from "@/lib/painel";
import { Miniatura } from "./Busca";
import { Cabecalho } from "./Cabecalho";
import { haQuanto, ondeEsta, SITUACAO } from "./formato";

export const metadata: Metadata = { title: "Visão geral" };
const FILTROS = ["busca", "situacao", "etapa", "falta", "revisao", "ordem"];
const MAXIMO = 8;

export default async function VisaoGeral({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await exigirPainel();
  // A lista morava aqui: quem guardou um endereço com filtro continua chegando nela.
  const antigos = Object.entries(await searchParams).filter((p): p is [string, string] => FILTROS.includes(p[0]) && typeof p[1] === "string");
  if (antigos.length) redirect(`/painel/atletas?${new URLSearchParams(antigos)}`);

  const time = await verRespostas();
  const agora = Date.now();
  const quantos = (s: string) => time.filter((m) => m.a.situacao === s).length;
  const avisos = precisaDeVoce(time, agora);
  const semComecar = quantos("convidado");
  const comecaram = time.filter((m) => m.a.situacao === "preenchendo" || m.a.situacao === "enviado");
  const porEtapa = ETAPAS.map((e, i) => ({ titulo: e.titulo, n: comecaram.filter((m) => m.a.feitas[i]).length }));
  const movimento = time
    .filter(({ a }) => a.online || a.mudanca)
    .sort((x, y) => Number(y.a.online) - Number(x.a.online) || (y.a.mudanca ?? "").localeCompare(x.a.mudanca ?? ""))
    .slice(0, 6);
  const provas = provasDoTime(time).filter((p) => p.iso).slice(0, 5);
  const { completos } = uniformes(time);
  const comFoto = time.filter((m) => m.a.foto).length;
  const autorizaram = time.filter((m) => m.d.autorizaImagem === "sim").length;
  const comSenha = time.filter((m) => m.a.temSenha).length;

  return (
    <main>
      <Cabecalho titulo="Visão geral" />
      <ul className="numeros">
        <li><Link href="/painel/atletas"><span className="titulo">{time.length}</span>Atletas</Link></li>
        {(["enviado", "preenchendo", "convidado", "pausado"] as const).map((s) => (
          <li key={s} data-s={s}><Link href={`/painel/atletas?situacao=${s}`}><span className="titulo">{quantos(s)}</span>{SITUACAO[s]}</Link></li>
        ))}
      </ul>

      <div className="quadros">
        <section className="quadro largo" aria-labelledby="q-precisa">
          <h2 id="q-precisa">Precisa de você</h2>
          {avisos.length || semComecar ? (
            <ul className="avisos">
              {avisos.slice(0, MAXIMO).map(({ a, motivo, acao }) => (
                <li key={a.id}>
                  <Miniatura nome={a.nome} foto={a.foto} />
                  <span><Link href={`/painel/${a.id}`}>{a.nome}</Link><span className="dica linha">{motivo}</span></span>
                  {acao === "chamar" && a.whatsapp
                    ? <a className="botao contorno" target="_blank" rel="noreferrer" href={`https://wa.me/${a.whatsapp}?text=${encodeURIComponent(mensagemPara(a))}`}>Chamar no WhatsApp</a>
                    : <Link className="botao contorno" href={`/painel/${a.id}`}>{acao === "revisar" ? "Revisar" : "Abrir ficha"}</Link>}
                </li>
              ))}
              {avisos.length > MAXIMO && <li><span className="dica">Mais {avisos.length - MAXIMO} atletas esperam uma ação. Resolva estes para ver os próximos.</span></li>}
              {semComecar > 0 && (
                <li>
                  <span className="miniatura titulo" aria-hidden="true">{semComecar}</span>
                  <span><strong>{semComecar === 1 ? "1 atleta não começou" : `${semComecar} atletas não começaram`}</strong><span className="dica linha">A lista tem a mensagem pronta para cada um.</span></span>
                  <Link className="botao contorno" href="/painel/atletas?situacao=convidado">Ver lista</Link>
                </li>
              )}
            </ul>
          ) : (
            <p className="dica">{time.length ? "Tudo em dia." : "Nenhum atleta ainda. Crie o primeiro em Novo atleta."}</p>
          )}
        </section>

        <section className="quadro" aria-labelledby="q-etapas">
          <h2 id="q-etapas">Etapas completas</h2>
          <p className="dica">{comecaram.length ? `${comecaram.length === 1 ? "1 atleta já começou" : `${comecaram.length} atletas já começaram`}. Toque em uma etapa para ver quem falta.` : "Aparece quando o primeiro atleta começar."}</p>
          {comecaram.length > 0 && (
            <ol className="barras">
              {porEtapa.map((e, i) => (
                <li key={e.titulo}>
                  <Link href={`/painel/atletas?falta=${i + 1}`} title={`${e.titulo}: ${e.n} de ${comecaram.length} completaram`}>
                    <span>{e.titulo}</span>
                    <span className="barra-trilho" aria-hidden="true"><i style={{ width: `${(e.n / comecaram.length) * 100}%` }} /></span>
                    <span className="mono">{e.n}<span className="so-leitor"> de {comecaram.length}</span></span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="quadro" aria-labelledby="q-movimento">
          <h2 id="q-movimento">Últimas mudanças</h2>
          {movimento.length ? (
            <ul className="linhas">
              {movimento.map(({ a }) => (
                <li key={a.id}>
                  <span><Link href={`/painel/${a.id}`}>{a.nome}</Link><span className="dica linha">{ondeEsta(a)}</span></span>
                  {a.online ? <span className="online">Aberta agora</span> : <span className="dica">{haQuanto(a.mudanca!, agora)}</span>}
                </li>
              ))}
            </ul>
          ) : <p className="dica">Ninguém mexeu no cadastro ainda.</p>}
        </section>

        <section className="quadro" aria-labelledby="q-provas">
          <h2 id="q-provas">Próximas provas</h2>
          {provas.length ? (
            <ul className="linhas">
              {provas.map((p) => (
                <li key={p.chave}>
                  <span><strong>{p.evento}</strong><span className="dica linha">{p.data} · {p.quem.length === 1 ? p.quem[0].nome : `${p.quem.length} atletas`}</span></span>
                  <span className="mono">{p.dias === 0 ? "Hoje" : p.dias === 1 ? "1 dia" : `${p.dias} dias`}</span>
                </li>
              ))}
            </ul>
          ) : <p className="dica">Nenhuma prova com data no calendário do time.</p>}
          <Link className="texto-botao" href="/painel/provas">Ver provas</Link>
        </section>

        <section className="quadro" aria-labelledby="q-pronto">
          <h2 id="q-pronto">O que já dá para usar</h2>
          <ul className="linhas">
            {([
              ["Medidas do uniforme", completos, "/painel/uniformes"], ["Foto de perfil", comFoto, "/painel/perfis?ver=foto"],
              ["Uso de imagem autorizado", autorizaram, "/painel/perfis?ver=imagem"], ["Senha criada", comSenha, "/painel/acessos?ver=senha"],
            ] as const).map(([nome, n, href]) => (
              <li key={nome}><Link href={href}>{nome}</Link><span className="mono">{n} de {time.length}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
