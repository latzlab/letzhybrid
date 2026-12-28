"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Arquivo, conferir, type Dados, ETAPAS, progresso } from "@/lib/cadastro";
import { Apresentacao } from "./Apresentacao";
import { Capa } from "./Capa";
import { chamar, Contexto } from "./contexto";
import { Conteudo, Endereco, Fechar, Historia, Medidas, Numeros, Provas, Voce } from "./etapas";
import { Simbolo } from "./Marca";
import { gsap, parado, useGSAP } from "./movimento";
import { Splits } from "./Splits";

type Tela = number | "capa" | "fim" | "senha";
const telaDoEndereco = (): Tela => {
  const n = Number(/^#etapa-(\d)$/.exec(location.hash)?.[1]);
  return n >= 1 && n <= 8 ? n - 1 : "capa";
};
const quando = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

export function Cadastro(p: {
  convite: string;
  primeiroNome: string;
  temSenha: boolean;
  situacao: "convidado" | "preenchendo" | "enviado";
  enviadoEm: string | null;
  mudouDepois: boolean;
  dadosIniciais: Dados;
  arquivosIniciais: Arquivo[];
}) {
  const { convite } = p;
  const [tela, setTela] = useState<Tela>("capa");
  const [d, setD] = useState(p.dadosIniciais);
  const [arquivos, setArquivos] = useState(p.arquivosIniciais);
  const [enviadoEm, setEnviadoEm] = useState(p.enviadoEm);
  const [mudou, setMudou] = useState(p.mudouDepois);
  const [tocados, setTocados] = useState<Set<string>>(new Set());
  const [cobrar, setCobrar] = useState<Set<number>>(new Set());
  const [salvo, setSalvo] = useState<"nada" | "salvando" | "salvo" | "erro">("nada");
  const [envio, setEnvio] = useState({ enviando: false, erro: "" });

  // ---------- Salvar sozinho ----------
  const atual = useRef(d);
  const pendente = useRef(false);
  const fila = useRef<Promise<void>>(Promise.resolve());
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const salvar = useCallback((): Promise<void> => {
    clearTimeout(relogio.current);
    // Um por vez, para um salvamento antigo nunca passar por cima do novo.
    fila.current = fila.current.then(async () => {
      if (!pendente.current) return;
      pendente.current = false;
      setSalvo("salvando");
      try {
        await chamar(convite, "/api/cadastro", { method: "PUT", body: JSON.stringify(atual.current) });
        if (!pendente.current) setSalvo("salvo");
      } catch {
        pendente.current = true;
        setSalvo("erro");
        relogio.current = setTimeout(salvar, 5000);
      }
    });
    return fila.current;
  }, [convite]);
  const mudar = useCallback(
    (parte: Partial<Dados> | ((d: Dados) => Partial<Dados>)) => {
      atual.current = { ...atual.current, ...(typeof parte === "function" ? parte(atual.current) : parte) };
      setD(atual.current);
      setMudou(true);
      pendente.current = true;
      clearTimeout(relogio.current);
      relogio.current = setTimeout(salvar, 800);
    },
    [salvar],
  );
  useEffect(() => {
    // Trocar de aplicativo no celular pode fechar a página: salva na saída.
    const saindo = () => {
      if (document.visibilityState !== "hidden" || !pendente.current) return;
      fetch("/api/cadastro", {
        method: "PUT",
        keepalive: true,
        headers: { "x-convite": convite, "content-type": "application/json" },
        body: JSON.stringify(atual.current),
      }).catch(() => {});
    };
    document.addEventListener("visibilitychange", saindo);
    return () => document.removeEventListener("visibilitychange", saindo);
  }, [convite]);

  // ---------- Telas ----------
  useEffect(() => {
    const ler = () => setTela(telaDoEndereco());
    ler();
    addEventListener("popstate", ler);
    return () => removeEventListener("popstate", ler);
  }, []);
  const titulo = useRef<HTMLHeadingElement>(null);
  const alvo = useRef<string | undefined>(undefined);
  const ir = useCallback(
    (nova: Tela, campo?: string) => {
      salvar();
      if (typeof nova === "number") {
        history.pushState(null, "", `#etapa-${nova + 1}`);
        if (campo) setCobrar((c) => new Set(c).add(nova));
      } else history.pushState(null, "", location.pathname);
      alvo.current = campo;
      setTela(nova);
    },
    [salvar],
  );
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    if (alvo.current) {
      focar(alvo.current);
      alvo.current = undefined;
      return;
    }
    scrollTo({ top: 0, behavior: "instant" });
    titulo.current?.focus({ preventScroll: true });
  }, [tela]);

  // ---------- Conferência ----------
  const temFoto = arquivos.some((a) => a.categoria === "perfil");
  const pendencias = useMemo(() => conferir(d, temFoto), [d, temFoto]);
  const feitas = useMemo(() => progresso(d, arquivos, Boolean(enviadoEm) && !mudou), [d, arquivos, enviadoEm, mudou]);
  const etapa = typeof tela === "number" ? tela : 0;
  const visiveis = useMemo(
    () => (cobrar.has(etapa) ? pendencias[etapa] : Object.fromEntries(Object.entries(pendencias[etapa]).filter(([c]) => tocados.has(c)))),
    [cobrar, etapa, pendencias, tocados],
  );
  const tocar = useCallback(
    (campo: string) => setTocados((t) => (t.has(campo) ? t : new Set(t).add(campo))),
    [],
  );

  function continuar() {
    const faltando = Object.keys(pendencias[etapa]);
    if (faltando.length) {
      setCobrar((c) => new Set(c).add(etapa));
      focar(faltando[0]);
      return;
    }
    ir(etapa + 1);
  }
  async function enviar() {
    setCobrar((c) => new Set(c).add(7));
    const etapaComErro = pendencias.findIndex((e) => Object.keys(e).length);
    if (etapaComErro >= 0) {
      const faltam = pendencias.reduce((n, e) => n + Object.keys(e).length, 0);
      setEnvio({ enviando: false, erro: faltam === 1 ? "Falta conferir 1 campo." : `Faltam ${faltam} campos para conferir.` });
      if (etapaComErro === 7) focar(Object.keys(pendencias[7])[0]);
      else scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setEnvio({ enviando: true, erro: "" });
    try {
      await salvar();
      const r = await chamar<{ enviado: string }>(convite, "/api/cadastro/enviar", { method: "POST", body: JSON.stringify(atual.current) });
      pendente.current = false;
      clearTimeout(relogio.current);
      setEnviadoEm(r.enviado);
      setMudou(false);
      ir("fim");
      setEnvio({ enviando: false, erro: "" });
    } catch (e) {
      setEnvio({ enviando: false, erro: (e as Error).message });
    }
  }

  const contexto = useMemo(
    () => ({ convite, d, mudar, erros: visiveis, tocar, arquivos, setArquivos }),
    [convite, d, mudar, visiveis, tocar, arquivos],
  );

  const folha = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (parado() || typeof tela !== "number") return;
      gsap
        .timeline({ defaults: { ease: "power3.out", clearProps: "all" } })
        .fromTo(".lado-numero", { opacity: 0, yPercent: 40 }, { opacity: 1, yPercent: 0, duration: 0.55 }, 0)
        .fromTo(".lado-titulo h1, .lado-titulo p:last-child", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.45, stagger: 0.06 }, 0.06)
        .fromTo(".folha form > *", { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.05 }, 0.08);
    },
    { dependencies: [tela], scope: folha },
  );

  const abertura = tela === "capa" && !p.temSenha && p.situacao === "convidado" && salvo === "nada";
  if (tela === "senha" || abertura)
    return (
      <Apresentacao
        convite={convite} primeiroNome={p.primeiroNome} email={d.email} antes={salvar}
        soSenha={!abertura} sair={abertura ? undefined : () => ir("capa")}
      />
    );
  if (tela === "capa" || tela === "fim") {
    const fim = tela === "fim";
    const comecou = p.situacao !== "convidado" || salvo !== "nada";
    const proxima = Math.max(0, feitas.findIndex((f, i) => !f && (i === 7 || Object.keys(pendencias[i]).length > 0)));
    const linhas = fim ? ["LETZ GO", "CHAMPZ."] : ["LETZ", "BORA,", `${p.primeiroNome.toUpperCase()}.`];
    return (
      <Capa key={tela} linhas={linhas} topo="Cadastro do time" tituloRef={titulo}>
        <p className="capa-texto">
          {fim
            ? `Cadastro recebido em ${quando(enviadoEm!)}. Mudou de endereço, bateu recorde, tem foto nova? Entre pela página inicial com o seu e-mail e a sua senha.`
            : enviadoEm
              ? mudou
                ? `Você mudou dados depois do envio de ${quando(enviadoEm)}. Abra a etapa 8 e envie de novo.`
                : `Seu cadastro foi enviado em ${quando(enviadoEm)}. Para mudar algo, edite e envie de novo.`
              : "São 8 etapas e tudo salva sozinho: pare e volte quando quiser."}
        </p>
        <div className="entrada-botoes">
          <button type="button" className="botao" onClick={() => ir(fim || enviadoEm ? 0 : comecou ? proxima : 0)}>
            {fim || enviadoEm ? "Abrir meu cadastro" : comecou ? `Continuar na etapa ${proxima + 1}` : "Começar"}
          </button>
          <button type="button" className="texto-botao" onClick={() => ir("senha")}>{p.temSenha ? "Trocar senha" : "Criar senha"}</button>
          <a className="texto-botao" href="/">Sair</a>
        </div>
      </Capa>
    );
  }

  const Tela = [Voce, Endereco, Medidas, Historia, Provas, Numeros, Conteudo][etapa];
  return (
    <Contexto.Provider value={contexto}>
      <div className="etapa" ref={folha}>
        <header className="lado">
          <div className="lado-topo">
            <button type="button" className="lado-marca" onClick={() => ir("capa")} aria-label="Voltar para a capa">
              <Simbolo />
              <span className="rotulo">LETZ Hybrid Club</span>
            </button>
            <p className="rotulo estado" role="status" data-erro={salvo === "erro" || undefined}>
              {{ nada: "", salvando: "Salvando", salvo: "Salvo", erro: "Sem conexão" }[salvo]}
            </p>
          </div>
          <Splits feitas={feitas} atual={etapa} ir={ir} />
          <div className="lado-titulo">
            <p className="titulo lado-numero" aria-hidden="true">{String(etapa + 1).padStart(2, "0")}</p>
            <h1 ref={titulo} tabIndex={-1} className="titulo">
              <span className="so-leitor">Etapa {etapa + 1} de 8: </span>
              {ETAPAS[etapa].titulo}
            </h1>
            <p>{ETAPAS[etapa].texto}</p>
          </div>
        </header>
        <main className="folha">
          <form
            noValidate
            autoComplete="on"
            onSubmit={(e) => {
              e.preventDefault();
              if (etapa === 7) enviar();
              else continuar();
            }}
          >
            {Tela ? <Tela key={etapa} /> : <Fechar pendencias={pendencias} feitas={feitas} ir={ir} />}
            <footer className="pe">
              {etapa > 0 && (
                <button type="button" className="botao contorno" onClick={() => ir(etapa - 1)}>Voltar</button>
              )}
              <button type="submit" className="botao" disabled={envio.enviando}>
                {etapa < 7 ? "Continuar" : envio.enviando ? "Enviando" : enviadoEm ? "Enviar de novo" : "Enviar cadastro"}
              </button>
              <p className="erro pe-erro" role="alert">
                {etapa === 7 ? envio.erro : cobrar.has(etapa) && Object.keys(visiveis).length ? "Confira os campos marcados." : ""}
              </p>
            </footer>
          </form>
        </main>
      </div>
    </Contexto.Provider>
  );
}

function focar(campo: string) {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>(`[data-campo="${CSS.escape(campo)}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
  });
}
