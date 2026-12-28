"use client";
import { useId, useState } from "react";

export function CampoSenha({ rotulo = "Senha", nova, erro, valor, aoMudar }: {
  rotulo?: string;
  nova?: boolean;
  erro?: string;
  valor?: string;
  aoMudar?: (v: string) => void;
}) {
  const [visivel, setVisivel] = useState(false);
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="caixa" data-erro={erro ? true : undefined}>
        <input
          id={id} name="senha" type={visivel ? "text" : "password"} required maxLength={200}
          autoComplete={nova ? "new-password" : "current-password"} autoCapitalize="none" spellCheck={false}
          value={valor} onChange={aoMudar && ((e) => aoMudar(e.target.value))}
        />
        <button type="button" className="texto-botao caixa-botao" aria-pressed={visivel} aria-label={visivel ? "Esconder senha" : "Mostrar senha"} onClick={() => setVisivel(!visivel)}>
          {visivel ? "Esconder" : "Mostrar"}
        </button>
      </div>
    </div>
  );
}
