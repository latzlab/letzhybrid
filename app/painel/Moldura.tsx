"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Simbolo } from "@/componentes/Marca";
import { acaoSair } from "./acoes";
import { Busca, type Achavel } from "./Busca";
import { Atualizar, NovoAtleta } from "./controles";

type Contagem = Record<"todos" | "convidado" | "preenchendo" | "enviado" | "pausado" | "revisar", number>;

const DESENHOS = {
  geral: "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z",
  atletas: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-3a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v3M16 3.5a4 4 0 0 1 0 7.5M19 14.5a4 4 0 0 1 3 3.8V21",
  perfis: "M3 4h18v16H3zM9 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM5.5 17c.5-2 1.800-3 3.500-3s3 1 3.500 3M15.500 9H18M15.500 13H18",
  acessos: "M4 11h16v10H4zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  provas: "M5 22V3h13l-3 4.500L18 12H5",
  uniformes: "M8 3 2 7l3 4 2-1.500V21h10V9.500L19 11l3-4-6-4a4 4 0 0 1-8 0z",
  planilha: "M12 3v12M7 10.500l5 5 5-5M4 20h16",
  sair: "M10 4H4v16h6M9 12h12M17 8l4 4-4 4",
  menu: "M3 6h18M3 12h18M3 18h18",
  seta: "M6 9l6 6 6-6",
  recolher: "M14 6l-6 6 6 6M20 4v16",
} as const;
const Icone = ({ n }: { n: keyof typeof DESENHOS }) => (
  <svg viewBox="0 0 24 24" className="icone" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d={DESENHOS[n]} /></svg>
);

const SUB = [
  ["", "Todos", "todos"], ["revisao=nao&situacao=enviado", "A revisar", "revisar"], ["situacao=convidado", "Sem começar", "convidado"],
  ["situacao=preenchendo", "Preenchendo", "preenchendo"], ["situacao=enviado", "Enviado", "enviado"], ["situacao=pausado", "Pausado", "pausado"],
] as const;
const PAGINAS = [
  ["perfis", "/painel/perfis", "Perfis"], ["acessos", "/painel/acessos", "Acessos"],
  ["provas", "/painel/provas", "Provas"], ["uniformes", "/painel/uniformes", "Uniformes"],
] as const;
const FORA_DA_FICHA = ["/painel", ...PAGINAS.map(([, href]) => href)] as string[];

function SubAtletas({ id, contagem, naLista }: { id: string; contagem: Contagem; naLista: boolean }) {
  const filtros = useSearchParams();
  // Marca o atalho que tem a mesma situação e revisão escolhidas na lista.
  const atual = ["revisao", "situacao"].map((n) => filtros.get(n) && `${n}=${filtros.get(n)}`).filter(Boolean).join("&");
  return (
    <ul id={id} className="menu-sub">
      {SUB.map(([filtro, nome, chave]) => (
        <li key={chave}>
          <Link href={`/painel/atletas${filtro && `?${filtro}`}`} aria-current={naLista && atual === filtro ? "page" : undefined}>
            {nome} <span className="mono">{contagem[chave]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Menu({ contagem, id, estreito }: { contagem: Contagem; id: string; estreito?: boolean }) {
  const caminho = usePathname();
  const emAtletas = !FORA_DA_FICHA.includes(caminho);
  const [aberto, setAberto] = useState(emAtletas);
  useEffect(() => { if (emAtletas) setAberto(true); }, [emAtletas]);
  const item = (n: keyof typeof DESENHOS, href: string, nome: string, ativo = caminho === href) => (
    <Link className="menu-item" href={href} aria-current={ativo ? "page" : undefined} title={estreito ? nome : undefined}><Icone n={n} /><span>{nome}</span></Link>
  );
  return (
    <nav aria-label="Painel">
      <ul>
        <li>{item("geral", "/painel", "Visão geral")}</li>
        <li>
          <div className="menu-grupo">
            {item("atletas", "/painel/atletas", "Atletas", emAtletas)}
            {!estreito && (
              <button type="button" aria-expanded={aberto} aria-controls={id} aria-label="Opções de Atletas" onClick={() => setAberto(!aberto)}><Icone n="seta" /></button>
            )}
          </div>
          {aberto && !estreito && <Suspense><SubAtletas id={id} contagem={contagem} naLista={caminho === "/painel/atletas"} /></Suspense>}
        </li>
        {PAGINAS.map(([n, href, nome]) => <li key={href}>{item(n, href, nome)}</li>)}
      </ul>
      <ul className="menu-pe">
        <li><a className="menu-item" href="/painel/planilha" title={estreito ? "Baixar planilha" : undefined}><Icone n="planilha" /><span>Baixar planilha</span></a></li>
        <li><form action={acaoSair}><button className="menu-item" title={estreito ? "Sair" : undefined}><Icone n="sair" /><span>Sair</span></button></form></li>
      </ul>
    </nav>
  );
}

export function Moldura({ recolhido, contagem, atletas, children }: { recolhido: boolean; contagem: Contagem; atletas: Achavel[]; children: ReactNode }) {
  const [estreito, setEstreito] = useState(recolhido);
  const [gaveta, setGaveta] = useState(false);
  const janela = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (gaveta) janela.current?.showModal();
    else janela.current?.close();
  }, [gaveta]);
  // A tela pode crescer com a gaveta aberta: no computador ela some e não pode prender o foco.
  useEffect(() => {
    const larga = matchMedia("(min-width: 1025px)");
    const fechar = () => larga.matches && setGaveta(false);
    larga.addEventListener("change", fechar);
    return () => larga.removeEventListener("change", fechar);
  }, []);
  const recolher = () => {
    document.cookie = `lhc_menu=${estreito ? "aberto" : "recolhido"}; path=/painel; max-age=31536000; samesite=lax`;
    setEstreito(!estreito);
  };
  const marca = <Link href="/painel" className="menu-marca" aria-label="LETZ Hybrid Club, visão geral"><Simbolo /><span className="rotulo">LETZ Hybrid Club</span></Link>;
  return (
    <div className="gestao" data-estreito={estreito || undefined}>
      <Atualizar />
      <a className="pular" href="#conteudo">Ir para o conteúdo</a>
      <aside className="menu">
        {marca}
        <Menu contagem={contagem} id="sub-atletas" estreito={estreito} />
        <button type="button" className="menu-item menu-recolher" onClick={recolher} aria-label={estreito ? "Abrir menu" : "Recolher menu"} title={estreito ? "Abrir menu" : undefined}>
          <Icone n="recolher" /><span>Recolher menu</span>
        </button>
      </aside>
      <dialog
        ref={janela} className="menu gaveta" aria-label="Menu" onClose={() => setGaveta(false)}
        onClick={(e) => { if (e.target === e.currentTarget || (e.target as Element).closest("a")) setGaveta(false); }}
      >
        {gaveta && (
          <div className="gaveta-corpo">
            <div className="gaveta-topo">{marca}<button type="button" className="texto-botao" onClick={() => setGaveta(false)}>Fechar</button></div>
            <Menu contagem={contagem} id="sub-atletas-celular" />
          </div>
        )}
      </dialog>
      <div className="gestao-lado">
        <header className="barra">
          <button type="button" className="barra-menu" aria-haspopup="dialog" onClick={() => setGaveta(true)}><Icone n="menu" />Menu</button>
          <Busca atletas={atletas} />
          <NovoAtleta />
        </header>
        <div className="painel" id="conteudo" tabIndex={-1}>{children}</div>
      </div>
    </div>
  );
}
