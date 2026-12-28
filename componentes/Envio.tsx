"use client";
import { useEffect, useRef, useState } from "react";
import { type Arquivo, type CategoriaArquivo, LIMITES, recusaArquivo } from "@/lib/cadastro";
import { chamar, useCadastro } from "./contexto";

type EmEnvio = { chave: string; nome: string; arquivo: File; parte: number; erro?: string; cancelar?: () => void };

const peso = (n: number) =>
  n >= 1048576 ? `${(n / 1048576).toFixed(n > 10485760 ? 0 : 1).replace(".", ",")} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;

function mandar(url: string, arquivo: File, convite: string, aoAndar: (parte: number) => void) {
  const x = new XMLHttpRequest();
  const pronto = new Promise<void>((ok, falha) => {
    x.upload.onprogress = (e) => e.lengthComputable && aoAndar(e.loaded / e.total);
    x.onload = () => (x.status < 300 ? ok() : falha(new Error("O envio foi recusado. Tente de novo.")));
    x.onerror = () => falha(new Error("A conexão caiu durante o envio."));
    x.onabort = () => falha(new Error("cancelado"));
    x.open("PUT", url);
    if (url.startsWith("/")) x.setRequestHeader("x-convite", convite);
    x.send(arquivo);
  });
  return { pronto, cancelar: () => x.abort() };
}

/** Fila de envio. Dois por vez, para não travar a internet do celular. */
function useEnvio(categoria: CategoriaArquivo) {
  const { convite, arquivos, setArquivos } = useCadastro();
  const [fila, setFila] = useState<EmEnvio[]>([]);
  const espera = useRef<EmEnvio[]>([]);
  const ativos = useRef(0);
  const cancelados = useRef(new Set<string>());
  const mudar = (chave: string, parte: Partial<EmEnvio>) =>
    setFila((f) => f.map((x) => (x.chave === chave ? { ...x, ...parte } : x)));
  const tirar = (chave: string) => setFila((f) => f.filter((x) => x.chave !== chave));

  async function enviar(item: EmEnvio) {
    try {
      const { id, enviarPara } = await chamar<{ id: string; enviarPara: string }>(convite, "/api/arquivos", {
        method: "POST",
        body: JSON.stringify({ categoria, nome: item.nome, tamanho: item.arquivo.size }),
      });
      if (cancelados.current.has(item.chave)) throw new Error("cancelado");
      const envio = mandar(enviarPara, item.arquivo, convite, (parte) => mudar(item.chave, { parte }));
      mudar(item.chave, { cancelar: envio.cancelar });
      await envio.pronto;
      const salvo = await chamar<Arquivo>(convite, `/api/arquivos/${id}/concluir`, { method: "POST" });
      setArquivos((a) => [...(categoria === "perfil" ? a.filter((x) => x.categoria !== "perfil") : a), salvo]);
      tirar(item.chave);
    } catch (e) {
      const mensagem = (e as Error).message;
      if (mensagem === "cancelado") tirar(item.chave);
      else mudar(item.chave, { erro: mensagem, cancelar: undefined });
    }
  }
  function andar() {
    while (ativos.current < 2 && espera.current.length) {
      const item = espera.current.shift()!;
      ativos.current++;
      enviar(item).finally(() => {
        ativos.current--;
        andar();
      });
    }
  }
  function incluir(lista: FileList | File[]) {
    let total = arquivos.filter((a) => a.categoria === categoria).length + fila.filter((f) => !f.erro).length;
    const novos = Array.from(lista, (arquivo) => {
      const erro = recusaArquivo(categoria, arquivo.name, arquivo.size, total);
      if (!erro) total++;
      return { chave: crypto.randomUUID(), nome: arquivo.name, arquivo, parte: 0, erro: erro || undefined };
    });
    setFila((f) => (categoria === "perfil" ? novos : [...f, ...novos]));
    espera.current.push(...novos.filter((n) => !n.erro));
    andar();
  }
  function cancelar(item: EmEnvio) {
    cancelados.current.add(item.chave);
    espera.current = espera.current.filter((x) => x.chave !== item.chave);
    item.cancelar?.();
    tirar(item.chave);
  }
  function repetir(item: EmEnvio) {
    mudar(item.chave, { erro: undefined, parte: 0 });
    espera.current.push({ ...item, erro: undefined, parte: 0 });
    andar();
  }
  const enviando = fila.some((f) => !f.erro);
  useEffect(() => {
    if (!enviando) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", avisar);
    return () => removeEventListener("beforeunload", avisar);
  }, [enviando]);
  return { fila, incluir, cancelar, repetir };
}

function Fila({ fila, cancelar, repetir }: Pick<ReturnType<typeof useEnvio>, "fila" | "cancelar" | "repetir">) {
  if (!fila.length) return null;
  return (
    <ul className="fila">
      {fila.map((f) => (
        <li key={f.chave}>
          <span className="fila-nome">{f.nome}</span>
          {f.erro ? (
            <span className="erro" role="alert">{f.erro}</span>
          ) : (
            <progress value={f.parte} max={1} aria-label={`Enviando ${f.nome}`} />
          )}
          <span className="mono fila-parte">{f.erro ? "" : `${Math.round(f.parte * 100)}%`}</span>
          {f.erro && f.arquivo.size > 0 && !/Formato|limite/.test(f.erro) && (
            <button type="button" className="texto-botao" onClick={() => repetir(f)}>Tentar de novo</button>
          )}
          <button type="button" className="texto-botao" onClick={() => cancelar(f)}>{f.erro ? "Dispensar" : "Cancelar"}</button>
        </li>
      ))}
    </ul>
  );
}

const aceitos = (c: CategoriaArquivo) =>
  c === "perfil" || c === "foto"
    ? "image/jpeg,image/png,image/webp"
    : c === "video"
      ? "video/mp4,video/quicktime,video/webm,.mov,.m4v"
      : LIMITES.outro.aceita.map((e) => `.${e}`).join(",");

export function FotoPerfil() {
  const { arquivos, erros } = useCadastro();
  const envio = useEnvio("perfil");
  const foto = arquivos.find((a) => a.categoria === "perfil");
  const [lado, setLado] = useState(0);
  const andamento = envio.fila.find((f) => !f.erro);
  const erro = erros.perfil && !andamento ? erros.perfil : "";
  return (
    <div className="campo">
      <div className="retrato">
        <label className="retrato-quadro" data-erro={erro ? true : undefined}>
          <input
            type="file"
            accept={aceitos("perfil")}
            data-campo="perfil"
            aria-describedby="retrato-dica"
            onChange={(e) => {
              if (e.target.files?.length) envio.incluir(e.target.files);
              e.target.value = "";
            }}
          />
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={foto.url}
              alt="Sua foto de perfil"
              onLoad={(e) => setLado(Math.min(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight))}
            />
          ) : (
            <span className="rotulo">{andamento ? `${Math.round(andamento.parte * 100)}%` : "Escolher foto"}</span>
          )}
        </label>
        <div className="retrato-texto">
          <h2>Foto de perfil</h2>
          <p>Rosto visível, boa luz, sem óculos escuros. Ela abre o seu perfil no time.</p>
          <p id="retrato-dica" className={erro ? "erro" : "dica"} aria-live="polite">
            {erro ||
              (foto && lado > 0 && lado < 1000
                ? `Esta foto tem ${lado} px no lado menor. Para usar em arte, mande uma com 1.000 px ou mais.`
                : foto
                  ? "Para trocar, toque na foto."
                  : LIMITES.perfil.texto)}
          </p>
        </div>
      </div>
      <Fila {...envio} />
    </div>
  );
}

export function EnvioArquivos({ categoria, titulo, texto }: { categoria: "foto" | "video" | "outro"; titulo: string; texto: string }) {
  const { convite, arquivos, setArquivos } = useCadastro();
  const envio = useEnvio(categoria);
  const [sobre, setSobre] = useState(false);
  const [falha, setFalha] = useState("");
  const meus = arquivos.filter((a) => a.categoria === categoria);
  async function remover(a: Arquivo) {
    setFalha("");
    try {
      await chamar(convite, `/api/arquivos/${a.id}`, { method: "DELETE" });
      setArquivos((lista) => lista.filter((x) => x.id !== a.id));
    } catch (e) {
      setFalha((e as Error).message);
    }
  }
  return (
    <div className="campo">
      <label
        className="soltar"
        data-sobre={sobre || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setSobre(true);
        }}
        onDragLeave={() => setSobre(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSobre(false);
          envio.incluir(e.dataTransfer.files);
        }}
      >
        <input
          type="file"
          multiple
          accept={aceitos(categoria)}
          onChange={(e) => {
            if (e.target.files?.length) envio.incluir(e.target.files);
            e.target.value = "";
          }}
        />
        <strong>{titulo}</strong>
        <span>{texto}</span>
        <span className="dica">{LIMITES[categoria].texto}</span>
        <span className="botao contorno" aria-hidden="true">Escolher</span>
      </label>
      <Fila {...envio} />
      {falha && <p className="erro" role="alert">{falha}</p>}
      {meus.length > 0 && (
        <ul className={categoria === "outro" ? "anexos" : "galeria"}>
          {meus.map((a) => (
            <li key={a.id}>
              {categoria === "foto" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.url} alt={a.nome} loading="lazy" />
              ) : categoria === "video" ? (
                <video src={`${a.url}#t=0.1`} controls preload="metadata" playsInline aria-label={a.nome} />
              ) : (
                <span className="fila-nome">{a.nome}</span>
              )}
              <span className="anexo-pe">
                <span className="mono">{peso(a.tamanho)}</span>
                <button type="button" className="texto-botao" onClick={() => remover(a)}>
                  Remover<span className="so-leitor"> {a.nome}</span>
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
