"use client";
import { useActionState, useRef, useState } from "react";
import { acaoCriar, acaoEscolher, acaoLogin, acaoToken } from "@/app/acoes";
import { nomeSimples } from "@/lib/cadastro";
import { CampoSenha } from "./CampoSenha";
import { gsap, parado, useGSAP } from "./movimento";

export type Nome = { id: string; nome: string; tem_senha: boolean };

/** Área de entrada da capa: primeiro acesso (token e nome) ou login de quem já tem senha. */
export function Entrada({ time }: { time: Nome[] | null }) {
  const [aba, setAba] = useState<"primeiro" | "login">("primeiro");
  const area = useRef<HTMLDivElement>(null);
  const primeira = useRef(true);
  useGSAP(
    () => {
      if (primeira.current) {
        primeira.current = false;
        return;
      }
      if (parado()) return;
      gsap.fromTo(".entrada-painel > *", { opacity: 0, x: aba === "login" ? 36 : -36 }, { opacity: 1, x: 0, duration: 0.45, stagger: 0.06, ease: "power3.out", clearProps: "all" });
    },
    { dependencies: [aba], scope: area },
  );
  return (
    <div className="entrada" ref={area}>
      <div className="abas" role="group" aria-label="Como você quer entrar">
        <button type="button" aria-pressed={aba === "primeiro"} onClick={() => setAba("primeiro")}>Primeiro acesso</button>
        <button type="button" aria-pressed={aba === "login"} onClick={() => setAba("login")}>Já tenho cadastro</button>
      </div>
      <div className="entrada-painel" key={aba}>
        {aba === "login" ? <Login /> : time ? <Nomes time={time} /> : <Token />}
      </div>
    </div>
  );
}

function Token() {
  const [erro, acao, enviando] = useActionState(acaoToken, "");
  return (
    <>
      <p>Digite o token que a equipe mandou.</p>
      <form action={acao} className="entrada-linha">
        <div className="campo">
          <label htmlFor="token">Token</label>
          <div className="caixa" data-erro={erro ? true : undefined}>
            {/* Escondido por estilo, e não com type="password", para o navegador não guardar o token como se fosse a senha do atleta. */}
            <input id="token" name="token" className="mono oculto" required inputMode="numeric" autoComplete="off" maxLength={40} aria-describedby={erro ? "token-erro" : undefined} />
          </div>
        </div>
        <button className="botao" disabled={enviando}>{enviando ? "Conferindo" : "Entrar"}</button>
        {erro && <p id="token-erro" className="erro" role="alert">{erro}</p>}
      </form>
    </>
  );
}

function Login() {
  const [estado, acao, enviando] = useActionState(acaoLogin, { erro: "", quem: "" });
  return (
    <>
      <p>Entre para continuar ou mudar os seus dados.</p>
      <form action={acao} className="entrada-pilha">
        <div className="campo">
          <label htmlFor="quem">E-mail ou WhatsApp</label>
          <div className="caixa" data-erro={estado.erro ? true : undefined}>
            <input id="quem" name="quem" required maxLength={160} autoComplete="username" autoCapitalize="none" spellCheck={false} defaultValue={estado.quem} />
          </div>
        </div>
        <CampoSenha erro={estado.erro} />
        {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
        <button className="botao" disabled={enviando}>{enviando ? "Conferindo" : "Entrar"}</button>
      </form>
      <Esqueceu />
    </>
  );
}
const Esqueceu = () => <p className="entrada-pe">Esqueceu a senha? Peça o seu link pessoal para a equipe e crie outra.</p>;

function Nomes({ time }: { time: Nome[] }) {
  const [busca, setBusca] = useState("");
  const [escolhido, setEscolhido] = useState<Nome | null>(null);
  const [erroCriar, criar, criando] = useActionState(acaoCriar, "");
  const lista = useRef<HTMLUListElement>(null);
  const alvo = nomeSimples(busca);
  const achados = time.filter((a) => alvo.split(" ").every((p) => nomeSimples(a.nome).includes(p)));
  const novo = alvo.length >= 2 && !time.some((a) => nomeSimples(a.nome) === alvo);

  useGSAP(
    () => {
      if (!parado()) gsap.from("li", { opacity: 0, y: 18, duration: 0.4, stagger: 0.025, delay: 0.5, ease: "power3.out", clearProps: "all" });
    },
    { scope: lista },
  );

  if (escolhido) return <SenhaDoNome atleta={escolhido} voltar={() => setEscolhido(null)} />;
  return (
    <>
      <p>Ache o seu nome e toque nele. Se não estiver na lista, digite o nome completo e crie o seu cadastro.</p>
      <div className="campo">
        <label htmlFor="busca">Seu nome</label>
        <div className="caixa">
          <input
            id="busca" type="search" autoComplete="off" autoCapitalize="words" spellCheck={false} maxLength={120}
            value={busca} onChange={(e) => setBusca(e.target.value)}
            // Enter só abre quando sobra um nome, para ninguém cair no cadastro de outra pessoa.
            onKeyDown={(e) => {
              if (e.key === "Enter" && achados.length === 1) lista.current?.querySelector("button")?.click();
            }}
          />
        </div>
      </div>
      <form action={acaoEscolher}>
        <ul className="nomes" ref={lista}>
          {achados.map((a) => (
            <li key={a.id}>
              {a.tem_senha ? (
                <button type="button" value={a.id} onClick={() => setEscolhido(a)}>
                  {a.nome}<span className="rotulo">Com senha</span>
                </button>
              ) : (
                <button name="id" value={a.id}>{a.nome}</button>
              )}
            </li>
          ))}
        </ul>
      </form>
      {novo && (
        <form action={criar} className="criar">
          <input type="hidden" name="nome" value={busca} />
          <p role="status">{achados.length ? "Não é nenhum destes?" : "Este nome ainda não está na lista."}</p>
          <button className="botao" disabled={criando}>{criando ? "Criando" : <>Criar meu cadastro como {busca.trim()}</>}</button>
          {erroCriar && <p className="erro" role="alert">{erroCriar}</p>}
        </form>
      )}
    </>
  );
}

function SenhaDoNome({ atleta, voltar }: { atleta: Nome; voltar: () => void }) {
  const [estado, acao, enviando] = useActionState(acaoLogin, { erro: "", quem: "" });
  return (
    <>
      <p><strong>{atleta.nome}</strong> já criou a senha. Digite para abrir o cadastro.</p>
      <form action={acao} className="entrada-pilha">
        <input type="hidden" name="id" value={atleta.id} />
        <CampoSenha erro={estado.erro} />
        {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
        <div className="entrada-botoes">
          <button className="botao" disabled={enviando}>{enviando ? "Conferindo" : "Entrar"}</button>
          <button type="button" className="texto-botao" onClick={voltar}>Escolher outro nome</button>
        </div>
      </form>
      <Esqueceu />
    </>
  );
}
