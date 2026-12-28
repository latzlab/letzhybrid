"use client";
import { useEffect, useRef, useState } from "react";
import { type Dados, ETAPAS, recusaAcesso, SENHA_MINIMO } from "@/lib/cadastro";
import { CampoSenha } from "./CampoSenha";
import { chamar } from "./contexto";
import { Simbolo } from "./Marca";
import { gsap, parado, useGSAP } from "./movimento";

const SEPARAR = [
  { nome: "Foto de perfil", texto: "Rosto visível e boa luz." },
  { nome: "CEP e endereço", texto: "Para onde vai o seu uniforme." },
  { nome: "Seus tamanhos", texto: "Camiseta, short e tênis." },
  { nome: "Tempos de prova", texto: "HYROX, corrida e estações." },
  { nome: "Fotos e vídeos", texto: "O original, não o do WhatsApp." },
];
const CORES = ["limao", "preto", "claro", "limao"] as const;
const ULTIMO = 3;

/** Abertura do primeiro acesso: mostra como funciona e termina com a criação da senha. */
export function Apresentacao({ convite, primeiroNome, email, soSenha, antes, falhou, sair }: {
  convite: string;
  primeiroNome: string;
  email: string;
  /** Só a tela de senha, para criar ou trocar. */
  soSenha?: boolean;
  /** Termina o que estiver salvando, porque a senha nova troca o link. */
  antes: () => Promise<void>;
  /** A senha não foi guardada: o link atual continua valendo. */
  falhou: () => void;
  sair?: () => void;
}) {
  const [passo, setPasso] = useState(soSenha ? ULTIMO : 0);
  const sentido = useRef(1);
  const tela = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const ir = (n: number) => {
    sentido.current = n > passo ? 1 : -1;
    setPasso(n);
  };
  useGSAP(
    () => {
      if (parado()) return;
      const x = 70 * sentido.current;
      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .fromTo(".ap-titulo span", { opacity: 0, x: x * 1.6 }, { opacity: 1, x: 0, duration: 0.8, stagger: 0.07, clearProps: "all" }, 0)
        .fromTo(".ap-corpo > *", { opacity: 0, x }, { opacity: 1, x: 0, duration: 0.6, stagger: 0.07, clearProps: "all" }, 0.12)
        .fromTo(".ap-simbolo svg", { rotation: -150, scale: 0.72 }, { rotation: 0, scale: 1, duration: 1.4, ease: "expo.out" }, 0);
    },
    { dependencies: [passo], scope: tela },
  );
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) primeira.current = false;
    else {
      scrollTo({ top: 0, behavior: "instant" });
      titulo.current?.focus({ preventScroll: true });
    }
  }, [passo]);

  const linhas = [["FALA,", `${primeiroNome.toUpperCase()}.`], ["8 ETAPAS"], ["SEPARE", "ANTES"], ["SUA", "SENHA"]][passo];
  return (
    <main className="ap" data-cor={CORES[passo]} ref={tela}>
      {passo === 0 && <div className="ap-simbolo"><Simbolo /></div>}
      <header className="ap-topo rotulo">
        <span>LETZ Hybrid Club</span>
        {soSenha ? (
          sair && <button type="button" className="texto-botao" onClick={sair}>Voltar</button>
        ) : (
          <span>{passo + 1} de {ULTIMO + 1}</span>
        )}
      </header>
      <div className="ap-miolo" key={passo}>
        <h1 ref={titulo} tabIndex={-1} className="titulo ap-titulo" style={{ "--letras": Math.max(6, ...linhas.map((l) => l.length)) } as React.CSSProperties}>
          {linhas.map((l) => <span key={l}>{l}</span>)}
        </h1>
        <div className="ap-corpo">
          {passo === 0 && <p className="ap-texto">Este é o seu cadastro no time. Em três telas você vê como funciona, cria a sua senha e começa.</p>}
          {passo === 1 && <Percurso />}
          {passo === 2 && <Separar />}
          {passo === ULTIMO && <CriarSenha {...{ convite, email, antes, falhou }} trocar={soSenha} />}
          {passo < ULTIMO && (
            <div className="ap-botoes">
              {passo > 0 && <button type="button" className="botao contorno" onClick={() => ir(passo - 1)}>Voltar</button>}
              <button type="button" className="botao" onClick={() => ir(passo + 1)}>{passo ? "Continuar" : "Vamos"}</button>
              {passo < ULTIMO - 1 && <button type="button" className="texto-botao" onClick={() => ir(ULTIMO)}>Pular apresentação</button>}
            </div>
          )}
          {passo === ULTIMO && !soSenha && <button type="button" className="texto-botao" onClick={() => ir(ULTIMO - 1)}>Voltar</button>}
        </div>
      </div>
    </main>
  );
}

/** A pessoa arrasta a barra e vê o que tem em cada etapa. */
function Percurso() {
  const [etapa, setEtapa] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const demo = useRef<gsap.core.Tween>(undefined);
  useGSAP(
    () => {
      if (parado()) return;
      // Percorre as oito uma vez, para mostrar que a barra se mexe.
      const p = { n: 0 };
      demo.current = gsap.to(p, { n: 7, duration: 1.1, delay: 0.6, ease: "power1.inOut", yoyo: true, repeat: 1, onUpdate: () => setEtapa(Math.round(p.n)) });
    },
    { scope: area },
  );
  useGSAP(
    () => {
      if (parado()) return;
      gsap.fromTo(".pc-troca", { yPercent: 28, opacity: 0.2 }, { yPercent: 0, opacity: 1, duration: 0.35, stagger: 0.04, ease: "power3.out", overwrite: true });
    },
    { dependencies: [etapa], scope: area },
  );
  const parar = () => demo.current?.kill();
  return (
    <div ref={area} className="pc">
      <div className="pc-placar" aria-hidden="true">
        <p className="titulo pc-numero pc-troca">{String(etapa + 1).padStart(2, "0")}</p>
        <div className="pc-troca">
          <p className="titulo pc-nome">{ETAPAS[etapa].titulo}</p>
          <p>{ETAPAS[etapa].texto}</p>
        </div>
      </div>
      <div className="pc-barra">
        <span className="splits" aria-hidden="true">
          {ETAPAS.map((e, i) => (
            <span key={e.chave} className="split" data-feita={i < etapa || undefined} aria-current={i === etapa ? "step" : undefined}><i /><i /></span>
          ))}
        </span>
        <input
          type="range" min={1} max={8} step={1} value={etapa + 1} aria-label="Ver cada etapa" aria-valuetext={`Etapa ${etapa + 1}, ${ETAPAS[etapa].titulo}. ${ETAPAS[etapa].texto}`}
          onPointerDown={parar} onKeyDown={parar}
          onChange={(e) => {
            parar();
            setEtapa(Number(e.target.value) - 1);
          }}
        />
      </div>
      <p className="rotulo">Arraste a barra</p>
    </div>
  );
}

/** Lista de separação. O fundo enche de limão a cada item marcado. */
function Separar() {
  const [feitos, setFeitos] = useState<Set<string>>(new Set());
  const area = useRef<HTMLDivElement>(null);
  const parte = feitos.size / SEPARAR.length;
  useGSAP(
    () => {
      gsap.to(".sp-fundo", { scaleY: parte, duration: parado() ? 0 : 0.7, ease: "expo.out" });
      if (parte === 1 && !parado()) gsap.fromTo(".sp-item", { y: 0 }, { y: -10, duration: 0.16, stagger: 0.05, yoyo: true, repeat: 1, ease: "power2.out" });
    },
    { dependencies: [parte], scope: area },
  );
  return (
    <div ref={area} className="sp">
      <div className="sp-fundo" aria-hidden="true" />
      <p className="ap-texto">Toque no que você já tem à mão. O que faltar dá para completar depois.</p>
      <ul>
        {SEPARAR.map((s) => (
          <li key={s.nome} className="sp-item">
            <label className="aceite">
              <input
                type="checkbox" checked={feitos.has(s.nome)}
                onChange={(e) => {
                  const novo = new Set(feitos);
                  if (e.target.checked) novo.add(s.nome);
                  else novo.delete(s.nome);
                  setFeitos(novo);
                }}
              />
              <span><strong>{s.nome}</strong><br />{s.texto}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mono" role="status">{parte === 1 ? "Tudo separado. LETZ BORA!" : `${feitos.size} de ${SEPARAR.length} separados`}</p>
    </div>
  );
}

function CriarSenha({ convite, email: inicial, antes, falhou, trocar }: { convite: string; email: Dados["email"]; antes: () => Promise<void>; falhou: () => void; trocar?: boolean }) {
  const [email, setEmail] = useState(inicial);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  async function criar(e: React.FormEvent) {
    e.preventDefault();
    const recusa = recusaAcesso(email, senha);
    setErro(recusa);
    if (recusa) return;
    setEnviando(true);
    try {
      await antes();
      const r = await chamar<{ convite: string }>(convite, "/api/acesso", { method: "POST", body: JSON.stringify({ email, senha }) });
      location.replace(`/a/${r.convite}${trocar ? "" : "#etapa-1"}`);
    } catch (falha) {
      falhou();
      setErro((falha as Error).message);
      setEnviando(false);
    }
  }
  return (
    <form className="entrada-pilha" noValidate onSubmit={criar}>
      <p className="ap-texto">Seu cadastro salva sozinho, então dá para parar no meio. Para voltar ou mudar algo depois, entre com este e-mail e esta senha.</p>
      <div className="campo">
        <label htmlFor="acesso-email">E-mail</label>
        <div className="caixa">
          <input id="acesso-email" name="email" type="email" required maxLength={160} autoComplete="username" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>
      <CampoSenha rotulo={trocar ? "Senha nova" : "Crie uma senha"} nova valor={senha} aoMudar={setSenha} erro={erro} />
      <div className="forca" aria-hidden="true">
        {Array.from({ length: SENHA_MINIMO }, (_, i) => <i key={i} data-cheio={i < senha.length || undefined} />)}
      </div>
      <p className="dica-senha">{SENHA_MINIMO} caracteres ou mais. Não use o token do time.</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button className="botao" disabled={enviando}>{enviando ? "Guardando" : trocar ? "Guardar senha" : "Criar senha e começar"}</button>
    </form>
  );
}
