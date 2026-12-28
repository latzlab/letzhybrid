"use client";
import { useActionState, useState, useTransition } from "react";
import { acaoConvidar, acaoEntrar, acaoTrocarLink } from "./acoes";

export function CopiarLink({ link }: { link: string }) {
  const [feito, setFeito] = useState(false);
  return (
    <button
      type="button"
      className="texto-botao"
      onClick={async () => {
        await navigator.clipboard.writeText(link);
        setFeito(true);
        setTimeout(() => setFeito(false), 2000);
      }}
    >
      {feito ? "Copiado" : "Copiar link"}
    </button>
  );
}

export function TrocarLink({ id }: { id: string }) {
  const [ocupado, iniciar] = useTransition();
  return (
    <button
      type="button"
      className="texto-botao"
      disabled={ocupado}
      onClick={() => {
        if (confirm("O link atual para de funcionar e a pessoa vai precisar do novo. Trocar?")) iniciar(() => acaoTrocarLink(id));
      }}
    >
      Trocar link
    </button>
  );
}

export function Convidar() {
  const [erro, acao, enviando] = useActionState(acaoConvidar, "");
  return (
    <form action={acao} className="convidar">
      <h2>Convidar atleta</h2>
      <div className="campo">
        <label htmlFor="nome">Nome</label>
        <div className="caixa"><input id="nome" name="nome" required maxLength={120} autoComplete="off" /></div>
      </div>
      <div className="campo">
        <label htmlFor="whatsapp">WhatsApp<span className="opcional"> opcional</span></label>
        <div className="caixa"><input id="whatsapp" name="whatsapp" type="tel" className="mono" placeholder="(11) 90000-0000" autoComplete="off" /></div>
      </div>
      <button className="botao" disabled={enviando}>Criar convite</button>
      {erro && <p className="erro" role="alert">{erro}</p>}
    </form>
  );
}

export function Entrar() {
  const [erro, acao, enviando] = useActionState(acaoEntrar, "");
  return (
    <form action={acao} className="convidar" style={{ maxWidth: 520 }}>
      <div className="campo">
        <label htmlFor="senha">Senha da equipe</label>
        <div className="caixa" data-erro={erro ? true : undefined}>
          <input id="senha" name="senha" type="password" required autoComplete="current-password" autoFocus />
        </div>
      </div>
      <button className="botao" disabled={enviando}>Entrar</button>
      {erro && <p className="erro" role="alert" style={{ flexBasis: "100%" }}>{erro}</p>}
    </form>
  );
}
