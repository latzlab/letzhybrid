"use client";
import { useId } from "react";
import type { Dados } from "@/lib/cadastro";
import { useCadastro } from "./contexto";

type Texto = { [K in keyof Dados]: Dados[K] extends string ? K : never }[keyof Dados];

type Base = {
  rotulo: string;
  dica?: string;
  opcional?: boolean;
  largura?: "meia" | "terco" | "dois-tercos";
};
type Entrada = Base & {
  /** Nome usado para achar o erro e levar o foco até o campo. */
  campo: string;
  valor: string;
  aoMudar: (v: string) => void;
  mascara?: (v: string) => string;
  mono?: boolean;
  prefixo?: string;
  sufixo?: string;
  linhas?: number;
  opcoes?: readonly (string | { valor: string; texto: string })[];
  aviso?: string;
} & Pick<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "inputMode" | "autoComplete" | "placeholder" | "maxLength" | "min" | "max" | "autoCapitalize"
  >;

export function Entrada(p: Entrada) {
  const { erros, tocar } = useCadastro();
  const id = useId();
  const erro = erros[p.campo];
  const comum = {
    id,
    name: p.campo,
    value: p.valor,
    "data-campo": p.campo,
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": erro || p.dica || p.aviso ? `${id}-dica` : undefined,
    onBlur: () => tocar(p.campo),
    className: p.mono ? "mono" : undefined,
    maxLength: p.maxLength,
    placeholder: p.placeholder,
  };
  const mudar = (e: { target: { value: string } }) => p.aoMudar(p.mascara ? p.mascara(e.target.value) : e.target.value);
  return (
    <div className={`campo ${p.largura ?? ""}`}>
      <label htmlFor={id}>
        {p.rotulo}
        {p.opcional && <span className="opcional"> opcional</span>}
      </label>
      <div className="caixa" data-erro={erro ? true : undefined}>
        {p.prefixo && <span className="afixo" aria-hidden="true">{p.prefixo}</span>}
        {p.opcoes ? (
          <select {...comum} onChange={mudar}>
            <option value="">Escolher</option>
            {p.opcoes.map((o) => {
              const { valor, texto } = typeof o === "string" ? { valor: o, texto: o } : o;
              return <option key={valor} value={valor}>{texto}</option>;
            })}
          </select>
        ) : p.linhas ? (
          <textarea {...comum} rows={p.linhas} onChange={mudar} />
        ) : (
          <input
            {...comum}
            type={p.type ?? "text"}
            inputMode={p.inputMode}
            autoComplete={p.autoComplete ?? "off"}
            autoCapitalize={p.autoCapitalize}
            min={p.min}
            max={p.max}
            onChange={mudar}
          />
        )}
        {p.sufixo && <span className="afixo" aria-hidden="true">{p.sufixo}</span>}
      </div>
      {(erro || p.aviso || p.dica) && (
        <p id={`${id}-dica`} className={erro ? "erro" : "dica"} aria-live="polite">{erro || p.aviso || p.dica}</p>
      )}
    </div>
  );
}

/** Campo de texto ligado direto a uma chave do cadastro. */
export function Campo({ campo, ...resto }: Omit<Entrada, "campo" | "valor" | "aoMudar"> & { campo: Texto }) {
  const { d, mudar } = useCadastro();
  return <Entrada {...resto} campo={campo} valor={d[campo]} aoMudar={(v) => mudar({ [campo]: v })} />;
}

export function Opcoes(p: {
  campo: string;
  rotulo: string;
  dica?: string;
  opcional?: boolean;
  valor: string;
  aoMudar: (v: string) => void;
  opcoes: readonly { valor: string; texto: string }[];
}) {
  const { erros, tocar } = useCadastro();
  const id = useId();
  const erro = erros[p.campo];
  return (
    <fieldset className="campo" aria-describedby={erro || p.dica ? `${id}-dica` : undefined}>
      <legend>
        {p.rotulo}
        {p.opcional && <span className="opcional"> opcional</span>}
      </legend>
      <div className="opcoes" data-erro={erro ? true : undefined}>
        {p.opcoes.map((o, i) => (
          <label key={o.valor} className="opcao">
            <input
              type="radio"
              name={id}
              value={o.valor}
              checked={p.valor === o.valor}
              data-campo={i === 0 ? p.campo : undefined}
              onChange={() => {
                p.aoMudar(o.valor);
                tocar(p.campo);
              }}
            />
            <span>{o.texto}</span>
          </label>
        ))}
      </div>
      {(erro || p.dica) && <p id={`${id}-dica`} className={erro ? "erro" : "dica"}>{erro || p.dica}</p>}
    </fieldset>
  );
}
export const simples = (itens: readonly string[]) => itens.map((v) => ({ valor: v, texto: v }));

export function Bloco({ titulo, texto, children }: { titulo?: string; texto?: string; children: React.ReactNode }) {
  return (
    <section className="bloco">
      {titulo && (
        <header className="bloco-topo">
          <h2>{titulo}</h2>
          {texto && <p>{texto}</p>}
        </header>
      )}
      <div className="grade">{children}</div>
    </section>
  );
}

/** Lista em que a pessoa acrescenta quantos itens quiser. */
export function Lista<T>(p: {
  itens: T[];
  aoMudar: (itens: T[]) => void;
  novo: () => T;
  limite: number;
  nome: string;
  acrescentar: string;
  children: (item: T, i: number, mudar: (parte: Partial<T>) => void) => React.ReactNode;
}) {
  const { itens, aoMudar } = p;
  return (
    <div className="lista">
      {itens.map((item, i) => (
        <fieldset key={i} className="item">
          <legend className="rotulo">{p.nome} {String(i + 1).padStart(2, "0")}</legend>
          <button type="button" className="texto-botao item-tirar" onClick={() => aoMudar(itens.filter((_, j) => j !== i))}>
            Remover<span className="so-leitor"> {p.nome} {i + 1}</span>
          </button>
          <div className="grade">
            {p.children(item, i, (parte) => aoMudar(itens.map((x, j) => (j === i ? { ...x, ...parte } : x))))}
          </div>
        </fieldset>
      ))}
      {itens.length < p.limite && (
        <button type="button" className="botao contorno" onClick={() => aoMudar([...itens, p.novo()])}>
          {p.acrescentar}
        </button>
      )}
    </div>
  );
}
