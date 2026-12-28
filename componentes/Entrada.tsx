"use client";
import { useActionState, useRef, useState } from "react";
import { acaoEscolher, acaoToken } from "@/app/acoes";

export function Token() {
  const [erro, acao, enviando] = useActionState(acaoToken, "");
  return (
    <form action={acao} className="entrada">
      <div className="campo">
        <label htmlFor="token">Token</label>
        <div className="caixa" data-erro={erro ? true : undefined}>
          <input id="token" name="token" className="mono" required inputMode="numeric" autoComplete="off" maxLength={40} aria-describedby={erro ? "token-erro" : undefined} />
        </div>
      </div>
      <button className="botao" disabled={enviando}>{enviando ? "Conferindo" : "Entrar"}</button>
      {erro && <p id="token-erro" className="erro" role="alert">{erro}</p>}
    </form>
  );
}

const simples = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function Nomes({ time }: { time: { id: string; nome: string }[] }) {
  const [busca, setBusca] = useState("");
  const lista = useRef<HTMLFormElement>(null);
  const partes = simples(busca).split(/\s+/);
  const achados = time.filter((a) => partes.every((p) => simples(a.nome).includes(p)));
  return (
    <div className="nomes">
      <div className="campo">
        <label htmlFor="busca">Seu nome</label>
        <div className="caixa">
          <input
            id="busca" type="search" autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="go"
            value={busca} onChange={(e) => setBusca(e.target.value)}
            // Enter só abre quando sobra um nome, para ninguém cair no cadastro de outra pessoa.
            onKeyDown={(e) => {
              if (e.key === "Enter" && achados.length === 1) lista.current?.querySelector("button")?.click();
            }}
          />
        </div>
      </div>
      <form ref={lista} action={acaoEscolher}>
        <ul>
          {achados.map((a) => (
            <li key={a.id}><button name="id" value={a.id}>{a.nome}</button></li>
          ))}
        </ul>
      </form>
      <p role="status" className="nomes-pe">
        {achados.length ? "Não está na lista? Fale com a equipe." : "Nenhum nome com essa busca. Confira a escrita ou fale com a equipe."}
      </p>
    </div>
  );
}
