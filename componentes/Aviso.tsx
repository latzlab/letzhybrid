import { Simbolo } from "./Marca";

export function Aviso({ linhas, children }: { linhas: string[]; children: React.ReactNode }) {
  return (
    <main className="capa">
      <Simbolo className="capa-simbolo" />
      <p className="capa-topo rotulo">LETZ Hybrid Club</p>
      <div className="capa-miolo">
        <h1 className="titulo capa-titulo" style={{ "--letras": Math.max(...linhas.map((l) => l.length)) } as React.CSSProperties}>
          {linhas.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </h1>
        {children}
      </div>
    </main>
  );
}
