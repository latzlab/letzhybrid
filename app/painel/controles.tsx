"use client";
import { usePathname, useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { acaoConvidar, acaoConvite, acaoEntrar, acaoExcluir, acaoPausar, acaoRevisar, acaoTrocarLink, acaoZerarSenha } from "./acoes";

export function CopiarLink({ link, rotulo = "Copiar link" }: { link: string; rotulo?: string }) {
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
      {feito ? "Copiado" : rotulo}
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

export function ZerarSenha({ id, nome }: { id: string; nome: string }) {
  const [ocupado, iniciar] = useTransition();
  return (
    <button
      type="button" className="texto-botao" disabled={ocupado}
      onClick={() => {
        if (confirm(`Zerar a senha de ${nome}? O link atual também deixa de valer. Depois, mande o link novo para a pessoa criar outra senha. Até lá, o cadastro volta a abrir pela lista de nomes, com o token do time.`)) iniciar(() => acaoZerarSenha(id));
      }}
    >
      Zerar senha
    </button>
  );
}

/** Botão e janela para criar o convite. Ao criar, abre a ficha nova. */
export function NovoAtleta() {
  const janela = useRef<HTMLDialogElement>(null);
  const [erro, acao, enviando] = useActionState(async (antes: string, formulario: FormData) => {
    const r = await acaoConvidar(antes, formulario);
    if (!r) janela.current?.close();
    return r;
  }, "");
  const caminho = usePathname();
  useEffect(() => janela.current?.close(), [caminho]);
  return (
    <>
      <button type="button" className="botao" onClick={() => janela.current?.showModal()}>Novo atleta</button>
      <dialog ref={janela} className="janela" aria-labelledby="novo-titulo">
        <form action={acao}>
          <h2 id="novo-titulo" className="titulo">Novo atleta</h2>
          <p>Cria o convite e abre a ficha, onde está o link pessoal para mandar.</p>
          <div className="campo">
            <label htmlFor="novo-nome">Nome</label>
            <div className="caixa"><input id="novo-nome" name="nome" required maxLength={120} autoComplete="off" /></div>
          </div>
          <div className="campo">
            <label htmlFor="novo-whatsapp">WhatsApp<span className="opcional"> opcional</span></label>
            <div className="caixa"><input id="novo-whatsapp" name="whatsapp" type="tel" className="mono" placeholder="(11) 90000-0000" autoComplete="off" /></div>
          </div>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="entrada-botoes">
            <button className="botao" disabled={enviando}>{enviando ? "Criando" : "Criar convite"}</button>
            <button type="button" className="texto-botao" onClick={() => janela.current?.close()}>Cancelar</button>
          </div>
        </form>
      </dialog>
    </>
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
    <button type="button" className="botao contorno" disabled={ocupado} onClick={() => iniciar(() => rota.refresh())}>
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
