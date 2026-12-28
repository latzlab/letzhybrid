"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { acaoConvidar, acaoConvite, acaoEntrar, acaoExcluir, acaoPausar, acaoRevisar, acaoTrocarLink } from "./acoes";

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

/** Busca os dados de novo a cada 20 segundos, enquanto a aba está na frente. */
export function Atualizar() {
  const rota = useRouter();
  useEffect(() => {
    const pulso = setInterval(() => document.visibilityState === "visible" && rota.refresh(), 20_000);
    const voltou = () => document.visibilityState === "visible" && rota.refresh();
    document.addEventListener("visibilitychange", voltou);
    return () => {
      clearInterval(pulso);
      document.removeEventListener("visibilitychange", voltou);
    };
  }, [rota]);
  return null;
}

export function BotaoAtualizar() {
  const rota = useRouter();
  const [ocupado, iniciar] = useTransition();
  return (
    <button type="button" className="botao" disabled={ocupado} onClick={() => iniciar(() => rota.refresh())}>
      {ocupado ? "Atualizando" : "Atualizar"}
    </button>
  );
}

export function Pausar({ id, nome, pausado }: { id: string; nome: string; pausado: boolean }) {
  const [ocupado, iniciar] = useTransition();
  return (
    <button
      type="button" className="texto-botao" disabled={ocupado}
      onClick={() => {
        if (pausado || confirm(`Pausar o cadastro de ${nome}? A pessoa deixa de abrir e editar até você ativar. Nada é apagado.`)) iniciar(() => acaoPausar(id, !pausado));
      }}
    >
      {pausado ? "Ativar" : "Pausar"}
    </button>
  );
}

export function Revisar({ id, revisado }: { id: string; revisado: boolean }) {
  const [ocupado, iniciar] = useTransition();
  return (
    <button type="button" className="botao contorno" disabled={ocupado} onClick={() => iniciar(() => acaoRevisar(id, !revisado))}>
      {revisado ? "Desfazer revisão" : "Marcar como revisado"}
    </button>
  );
}

export function Convite({ id, nome, whatsapp }: { id: string; nome: string; whatsapp: string }) {
  const [aviso, acao, enviando] = useActionState(acaoConvite, "");
  return (
    <form action={acao} className="convidar">
      <h2>Convite</h2>
      <input type="hidden" name="id" value={id} />
      <div className="campo">
        <label htmlFor="convite-nome">Nome na lista da entrada</label>
        <div className="caixa"><input id="convite-nome" name="nome" required maxLength={120} autoComplete="off" defaultValue={nome} key={nome} /></div>
      </div>
      <div className="campo">
        <label htmlFor="convite-whatsapp">WhatsApp<span className="opcional"> opcional</span></label>
        <div className="caixa"><input id="convite-whatsapp" name="whatsapp" type="tel" className="mono" autoComplete="off" defaultValue={whatsapp} key={whatsapp} /></div>
      </div>
      <button className="botao contorno" disabled={enviando}>Salvar convite</button>
      {aviso && <p className={aviso === "Salvo." ? "dica" : "erro"} role="status" style={{ flexBasis: "100%" }}>{aviso}</p>}
    </form>
  );
}

export function Excluir({ id, nome }: { id: string; nome: string }) {
  const janela = useRef<HTMLDialogElement>(null);
  const [erro, acao, enviando] = useActionState(acaoExcluir, "");
  return (
    <>
      <button type="button" className="texto-botao perigo" onClick={() => janela.current?.showModal()}>Excluir cadastro</button>
      <dialog ref={janela} className="janela" aria-labelledby="excluir-titulo">
        <form action={acao}>
          <h2 id="excluir-titulo" className="titulo">Excluir?</h2>
          <p>Apaga de vez as respostas, as autorizações, as fotos e os vídeos. Não tem como desfazer. Para só bloquear o acesso, use Pausar.</p>
          <input type="hidden" name="id" value={id} />
          <div className="campo">
            <label htmlFor="confirma">Digite <strong>{nome}</strong> para confirmar</label>
            <div className="caixa"><input id="confirma" name="confirma" required autoComplete="off" /></div>
          </div>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="entrada-botoes">
            <button className="botao perigo" disabled={enviando}>{enviando ? "Excluindo" : "Excluir de vez"}</button>
            <button type="button" className="texto-botao" onClick={() => janela.current?.close()}>Cancelar</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
