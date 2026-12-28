"use client";
import { ETAPAS } from "@/lib/cadastro";

/** Grafismo "16 splits" do brandbook: oito corridas e oito estações. Aqui, um par por etapa. */
export function Splits({ feitas, atual, ir }: { feitas: boolean[]; atual?: number; ir?: (etapa: number) => void }) {
  const par = (
    <>
      <i />
      <i />
    </>
  );
  if (!ir)
    return (
      <span className="splits" role="img" aria-label={`${feitas.filter(Boolean).length} de 8 etapas`}>
        {ETAPAS.map((e, i) => (
          <span key={e.chave} className="split" data-feita={feitas[i] || undefined}>
            {par}
          </span>
        ))}
      </span>
    );
  return (
    <nav className="splits" aria-label="Etapas do cadastro">
      {ETAPAS.map((e, i) => (
        <button
          key={e.chave}
          type="button"
          className="split"
          data-feita={feitas[i] || undefined}
          aria-current={i === atual ? "step" : undefined}
          aria-label={`Etapa ${i + 1}, ${e.titulo}${feitas[i] ? ", completa" : ""}`}
          title={e.titulo}
          onClick={() => ir(i)}
        >
          {par}
        </button>
      ))}
    </nav>
  );
}
