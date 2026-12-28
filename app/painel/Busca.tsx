"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { digitos, nomeSimples } from "@/lib/cadastro";
import { SITUACAO } from "./formato";

export type Achavel = { id: string; nome: string; foto: string | null; situacao: keyof typeof SITUACAO; detalhe: string; texto: string; telefone: string };
const MAXIMO = 8;

/** Acha um atleta de qualquer página: nome, apelido, e-mail, telefone, Instagram ou cidade. */
export function Busca({ atletas }: { atletas: Achavel[] }) {
  const rota = useRouter();
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState("");
  const [aberta, setAberta] = useState(false);
  const [marcado, setMarcado] = useState(0);
  const partes = nomeSimples(texto).replace(/(^|\s)@/g, "$1").split(" ").filter(Boolean);
  const numero = digitos(texto);
  const achados = partes.length
    ? atletas.filter((a) => partes.every((p) => a.texto.includes(p)) || (numero.length >= 4 && /^[\d\s()+-]+$/.test(texto) && a.telefone.includes(numero)))
    : [];
  const lista = achados.slice(0, MAXIMO);
  const mostrar = aberta && partes.length > 0;

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      const onde = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || onde.closest("input, textarea, select, dialog")) return;
      e.preventDefault();
      campo.current?.focus();
    };
    document.addEventListener("keydown", atalho);
    return () => document.removeEventListener("keydown", atalho);
  }, []);

  const abrir = (id: string) => {
    setTexto("");
    setAberta(false);
    campo.current?.blur();
    rota.push(`/painel/${id}`);
  };
  return (
    <div className="busca" role="search" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAberta(false); }}>
      <div className="caixa">
        <svg viewBox="0 0 24 24" className="icone" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.500 18a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15zM16 16l5.500 5.500" /></svg>
        <input
          ref={campo} type="search" role="combobox" aria-label="Buscar atleta" placeholder="Buscar atleta" autoComplete="off" spellCheck={false}
          aria-expanded={mostrar} aria-controls="busca-lista" aria-autocomplete="list"
          aria-activedescendant={mostrar && lista[marcado] ? `busca-${lista[marcado].id}` : undefined}
          title="Nome, apelido, e-mail, telefone, Instagram ou cidade" value={texto}
          onFocus={() => setAberta(true)}
          onChange={(e) => { setTexto(e.target.value); setAberta(true); setMarcado(0); }}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setTexto(""); setAberta(false); }
            if (!mostrar || !lista.length || e.nativeEvent.isComposing) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setMarcado((marcado + (e.key === "ArrowDown" ? 1 : lista.length - 1)) % lista.length);
            }
            if (e.key === "Enter" && lista[marcado]) abrir(lista[marcado].id);
          }}
        />
        <kbd className="mono" aria-hidden="true">/</kbd>
      </div>
      <p className="so-leitor" role="status">{mostrar && (achados.length === 1 ? "1 atleta encontrado" : `${achados.length} atletas encontrados`)}</p>
      <div className="busca-solta" hidden={!mostrar}>
        <ul id="busca-lista" role="listbox" aria-label="Atletas encontrados">
          {lista.map((a, i) => (
            <li
              key={a.id} id={`busca-${a.id}`} role="option" aria-selected={i === marcado}
              onPointerDown={(e) => e.preventDefault()} onPointerMove={() => setMarcado(i)} onClick={() => abrir(a.id)}
            >
              <Miniatura nome={a.nome} foto={a.foto} />
              <span><strong>{a.nome}</strong>{a.detalhe && <span className="dica linha">{a.detalhe}</span>}</span>
              <span className="etiqueta rotulo" data-s={a.situacao}>{SITUACAO[a.situacao]}</span>
            </li>
          ))}
        </ul>
        {!lista.length && <p>Ninguém com “{texto.trim()}”.</p>}
        {achados.length > MAXIMO && <p className="dica">Mais {achados.length - MAXIMO}. Continue digitando para achar.</p>}
      </div>
    </div>
  );
}

export function Miniatura({ nome, foto }: { nome: string; foto: string | null }) {
  return foto ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="miniatura" src={foto} alt="" loading="lazy" />
  ) : (
    <span className="miniatura mono" aria-hidden="true">{nome[0]}</span>
  );
}
