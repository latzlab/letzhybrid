"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Arquivo, conferir, type Dados, ETAPAS, etapaParaContinuar, progresso } from "@/lib/cadastro";
import { Apresentacao } from "./Apresentacao";
import { Capa } from "./Capa";
import { chamar, Contexto, Recusa } from "./contexto";
import { Conteudo, Endereco, Fechar, Historia, Medidas, Numeros, Provas, Voce } from "./etapas";
import { Simbolo } from "./Marca";
import { gsap, parado, useGSAP } from "./movimento";
import { Splits } from "./Splits";

type Tela = number | "capa" | "fim" | "senha";
const telaDoEndereco = (): Tela => {
  if (location.hash === "#senha") return "senha";
  const n = Number(/^#etapa-(\d)$/.exec(location.hash)?.[1]);
  return n >= 1 && n <= 8 ? n - 1 : "capa";
};
const quando = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

export function Cadastro(p: {
  convite: string;
  /** Edição pelo painel: endereço da ficha para onde voltar e o que fazer ao concluir. */
  equipe?: { ficha: string; concluir: () => Promise<void> };
  primeiroNome: string;
  nome?: string;
  temSenha: boolean;
  situacao: "convidado" | "preenchendo" | "enviado";
  enviadoEm: string | null;
  mudouDepois: boolean;
  dadosIniciais: Dados;
  arquivosIniciais: Arquivo[];
}) {
  const { convite, equipe } = p;
  const [tela, setTela] = useState<Tela>("capa");
  const [d, setD] = useState(p.dadosIniciais);
  const [arquivos, setArquivos] = useState(p.arquivosIniciais);
  const [enviadoEm, setEnviadoEm] = useState(p.enviadoEm);
  const [mudou, setMudou] = useState(p.mudouDepois);
  const [tocados, setTocados] = useState<Set<string>>(new Set());
  const [cobrar, setCobrar] = useState<Set<number>>(new Set());
  const [salvo, setSalvo] = useState<"nada" | "salvando" | "salvo" | "erro" | "fechado">("nada");
  const [envio, setEnvio] = useState({ enviando: false, erro: "" });

  // ---------- Salvar sozinho ----------
  const atual = useRef(d);
  // Campos mudados e ainda não salvos. Só eles viajam, para não apagar o que outra pessoa escreveu nos demais.
  const pendente = useRef(new Set<keyof Dados>());
  const parte = () => JSON.stringify(Object.fromEntries([...pendente.current].map((c) => [c, atual.current[c]])));
  // Enquanto a senha é trocada, o link atual deixa de valer: a recusa é esperada, e quem leva ao link novo é a tela da senha.
  const trocando = useRef(false);
  const fechar = useCallback(() => {
    if (trocando.current) return;
    setSalvo("fechado");
    // Pausado, excluído ou senha trocada em outro lugar: a própria página explica.
    if (!equipe) location.replace(location.pathname);
  }, [equipe]);
  const fila = useRef<Promise<void>>(Promise.resolve());
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const salvar = useCallback((): Promise<void> => {
    clearTimeout(relogio.current);
    // Um por vez, para um salvamento antigo nunca passar por cima do novo.
    fila.current = fila.current.then(async () => {
      if (!pendente.current.size) return;
      const indo = [...pendente.current];
      const corpo = parte();
      pendente.current.clear();
      setSalvo("salvando");
      try {
        await chamar(convite, "/api/cadastro", { method: "PUT", body: corpo });
        if (!pendente.current.size) setSalvo("salvo");
      } catch (e) {
        for (const campo of indo) pendente.current.add(campo);
        if (e instanceof Recusa && e.status === 401) return fechar();
        setSalvo("erro");
        relogio.current = setTimeout(salvar, 5000);
      }
    });
    return fila.current;
  }, [convite, fechar]);
  const mudar = useCallback(
    (mudanca: Partial<Dados> | ((d: Dados) => Partial<Dados>)) => {
      const novo = typeof mudanca === "function" ? mudanca(atual.current) : mudanca;
      atual.current = { ...atual.current, ...novo };
      for (const campo of Object.keys(novo)) pendente.current.add(campo as keyof Dados);
      setD(atual.current);
      setMudou(true);
      clearTimeout(relogio.current);
      relogio.current = setTimeout(salvar, 800);
    },
    [salvar],
  );
  useEffect(() => {
    // Trocar de aplicativo no celular pode fechar a página: salva na saída.
    const saindo = () => {
      if (document.visibilityState !== "hidden" || !pendente.current.size) return;
      fetch("/api/cadastro", {
        method: "PUT",
        keepalive: true,
        headers: { "x-convite": convite, "content-type": "application/json" },
        body: parte(),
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

  // ---------- Onde o atleta está ----------
  useEffect(() => {
    if (equipe) return;
    const avisar = () => {
      if (document.visibilityState !== "visible") return;
      chamar(convite, "/api/cadastro/etapa", { method: "POST", body: JSON.stringify({ etapa: typeof tela === "number" ? tela + 1 : tela === "fim" ? 8 : 0 }) }).catch(
        (e) => e instanceof Recusa && e.status === 401 && fechar(),
      );
    };
    const inicio = setTimeout(avisar, 400);
    const pulso = setInterval(avisar, 60_000);
    return () => {
      clearTimeout(inicio);
      clearInterval(pulso);
    };
  }, [tela, convite, equipe, fechar]);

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
    // A equipe pode corrigir um campo sem ter de completar os outros.
    if (faltando.length && !equipe) {
      setCobrar((c) => new Set(c).add(etapa));
      focar(faltando[0]);
      return;
    }
    ir(etapa + 1);
  }
  async function enviar() {
    if (equipe) {
      setEnvio({ enviando: true, erro: "" });
      await salvar();
      if (pendente.current.size) return setEnvio({ enviando: false, erro: "Não deu para salvar. Confira a internet e tente de novo." });
      try {
        await equipe.concluir();
        location.href = equipe.ficha;
      } catch {
        setEnvio({ enviando: false, erro: "Não deu para concluir. Tente de novo." });
      }
      return;
    }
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
      // Quem nunca salvou nada (só tem o que o convite sugeriu) também passa por aqui.
      await salvar();
      if (pendente.current.size) throw new Error("Sem conexão. Confira a internet e tente de novo.");
      const r = await chamar<{ enviado: string }>(convite, "/api/cadastro/enviar", { method: "POST", body: JSON.stringify({ usarSalvo: true }) });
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
    () => ({ convite, equipe: Boolean(equipe), d, mudar, erros: visiveis, tocar, arquivos, setArquivos }),
    [convite, equipe, d, mudar, visiveis, tocar, arquivos],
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

  async function voltarParaFicha() {
    await salvar();
    if (!pendente.current.size || confirm("A última mudança não foi salva. Sair mesmo assim?")) location.href = equipe!.ficha;
  }
  const abertura = tela === "capa" && !p.temSenha && p.situacao !== "enviado" && salvo === "nada";
  if (!equipe && (tela === "senha" || abertura))
    return (
      <Apresentacao
        convite={convite} primeiroNome={p.primeiroNome} email={d.email} antes={() => {
          trocando.current = true;
          return salvar();
        }}
        falhou={() => {
          trocando.current = false;
        }}
        soSenha={!abertura} sair={abertura ? undefined : () => ir("capa")}
      />
    );
  if (!equipe && (tela === "capa" || tela === "fim")) {
    const fim = tela === "fim";
    const comecou = p.situacao !== "convidado" || salvo !== "nada";
    const proxima = etapaParaContinuar(pendencias, feitas);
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
          {enviadoEm && !mudou ? (
            <>
              <a className="botao" href={`/a/${convite}/perfil`}>Ver meu perfil</a>
              <button type="button" className="texto-botao" onClick={() => ir(0)}>Editar cadastro</button>
            </>
          ) : (
            <>
              <button type="button" className="botao" onClick={() => ir(enviadoEm ? 7 : comecou ? proxima : 0)}>
                {enviadoEm ? "Abrir a etapa 8" : comecou ? `Continuar na etapa ${proxima + 1}` : "Começar"}
              </button>
              {comecou && <a className="texto-botao" href={`/a/${convite}/perfil`}>Ver meu perfil</a>}
            </>
          )}
          <button type="button" className="texto-botao" onClick={() => ir("senha")}>{p.temSenha ? "Trocar senha" : "Criar senha"}</button>
          <a className="texto-botao" href="/sair">Sair</a>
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
            <button type="button" className="lado-marca" onClick={() => (equipe ? voltarParaFicha() : ir("capa"))} aria-label={equipe ? "Voltar para a ficha" : "Voltar para a capa"}>
              <Simbolo />
              <span className="rotulo">{equipe ? "Voltar à ficha" : "LETZ Hybrid Club"}</span>
            </button>
            <p className="rotulo estado" role="status" data-erro={salvo === "erro" || salvo === "fechado" || undefined}>
              {{ nada: "", salvando: "Salvando", salvo: "Salvo", erro: "Sem conexão", fechado: equipe ? "Entre no painel de novo" : "Fechado" }[salvo]}
            </p>
          </div>
          <Splits feitas={feitas} atual={etapa} ir={ir} />
          <div className="lado-titulo">
            <p className="titulo lado-numero" aria-hidden="true">{String(etapa + 1).padStart(2, "0")}</p>
            <h1 ref={titulo} tabIndex={-1} className="titulo">
              <span className="so-leitor">Etapa {etapa + 1} de 8: </span>
              {ETAPAS[etapa].titulo}
            </h1>
            <p>{equipe ? `Você está editando o cadastro de ${p.nome}. Salva sozinho.` : ETAPAS[etapa].texto}</p>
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
                {etapa < 7 ? "Continuar" : equipe ? (envio.enviando ? "Concluindo" : "Concluir revisão") : envio.enviando ? "Enviando" : enviadoEm ? "Enviar de novo" : "Enviar cadastro"}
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
