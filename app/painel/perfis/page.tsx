import type { Metadata } from "next";
import Link from "next/link";
import { NUMEROS } from "@/lib/cadastro";
import { verRespostas, type Membro } from "@/lib/equipe";
import { exigirPainel } from "@/lib/painel";
import { Abas } from "../Abas";
import { Cabecalho } from "../Cabecalho";

export const metadata: Metadata = { title: "Perfis" };
const VER: Record<string, (m: Membro) => boolean> = {
  "": () => true, foto: (m) => Boolean(m.a.foto), semfoto: (m) => !m.a.foto, imagem: (m) => m.d.autorizaImagem === "sim",
};
const IMAGEM: Record<string, string> = { sim: "Autorizou o uso de imagem", nao: "Não autorizou o uso de imagem" };
const quantidade = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export default async function Perfis({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  await exigirPainel();
  const time = await verRespostas();
  const pedido = (await searchParams).ver ?? "";
  const ver = Object.hasOwn(VER, pedido) ? pedido : "";
  const n = (v: string) => time.filter(VER[v]).length;
  // Quem tem foto vem primeiro.
  const lista = time.filter(VER[ver]).sort((x, y) => Number(Boolean(y.a.foto)) - Number(Boolean(x.a.foto)));
  return (
    <main>
      <Cabecalho titulo="Perfis" texto="O perfil que cada atleta vê, montado com as respostas do cadastro." />
      <Abas base="/painel/perfis" atual={ver} opcoes={[["", "Todos", n("")], ["foto", "Com foto", n("foto")], ["semfoto", "Sem foto", n("semfoto")], ["imagem", "Autorizou imagem", n("imagem")]]} />
      <ul className="perfis">
        {lista.map(({ a, d, fotos, videos }) => {
          const melhor = NUMEROS[0].itens.find((i) => d.numeros[i.chave]?.trim());
          return (
            <li key={a.id}>
              <a href={`/revisar/${a.id}/perfil`} className="perfil-foto" data-vazio={!a.foto || undefined} aria-label={`Ver perfil de ${a.nome}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {a.foto ? <img src={a.foto} alt="" loading="lazy" /> : <span className="titulo" aria-hidden="true">{(d.apelido.trim() || a.nome)[0]}</span>}
              </a>
              <h2>{d.apelido.trim() || a.nome}</h2>
              <p className="dica">{[d.apelido.trim() && a.nome, d.cidade && [d.cidade, d.uf].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "Cidade não informada"}</p>
              {d.bioCurta.trim() && <p className="perfil-frase">{d.bioCurta}</p>}
              <dl>
                <div><dt>HYROX</dt><dd>{melhor ? <><span className="mono">{d.numeros[melhor.chave]}</span> {melhor.rotulo}</> : <span className="dica">Sem tempo</span>}</dd></div>
                <div><dt>Conteúdo</dt><dd>{quantidade(fotos, "foto", "fotos")}, {quantidade(videos, "vídeo", "vídeos")}</dd></div>
                <div><dt>Imagem</dt><dd>{IMAGEM[d.autorizaImagem] ?? "Ainda não respondeu"}</dd></div>
              </dl>
              <div className="perfil-acoes">
                <a className="texto-botao" href={`/revisar/${a.id}/perfil`}>Ver perfil</a>
                <Link className="texto-botao" href={`/painel/${a.id}`}>Ficha</Link>
                <a className="texto-botao" href={`/revisar/${a.id}#etapa-4`}>Editar</a>
              </div>
            </li>
          );
        })}
      </ul>
      {!lista.length && <p className="vazio">Ninguém neste filtro.</p>}
    </main>
  );
}
