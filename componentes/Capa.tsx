"use client";
import { type CSSProperties, type ReactNode, type Ref, useRef } from "react";
import { Simbolo } from "./Marca";
import { gsap, parado, useGSAP } from "./movimento";

type Props = { linhas: string[]; topo?: string; tituloRef?: Ref<HTMLHeadingElement>; children: ReactNode };

/** Tela de abertura limão. Trocar as linhas do título refaz a entrada. */
export function Capa(p: Props) {
  return <Tela key={p.linhas.join(" ")} {...p} />;
}

function Tela({ linhas, topo, tituloRef, children }: Props) {
  const tela = useRef<HTMLElement>(null);
  useGSAP(
    (_, seguro) => {
      if (parado()) return;
      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .fromTo(".capa-simbolo svg", { rotation: -150, scale: 0.72 }, { rotation: 0, scale: 1, duration: 1.5, ease: "expo.out" }, 0)
        .fromTo(
          ".capa-titulo span",
          { autoAlpha: 0, yPercent: 70, clipPath: "inset(-25% -5% 100% -5%)" },
          { autoAlpha: 1, yPercent: 0, clipPath: "inset(-25% -5% -25% -5%)", duration: 0.9, stagger: 0.09, clearProps: "transform,clipPath" },
          0.05,
        )
        .fromTo(".capa-miolo > :not(h1)", { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, clearProps: "transform" }, 0.4);

      // No computador, o símbolo acompanha o ponteiro de leve.
      if (!matchMedia("(hover: hover) and (min-width: 901px)").matches) return;
      const x = gsap.quickTo(".capa-simbolo svg", "x", { duration: 0.9, ease: "power3" });
      const y = gsap.quickTo(".capa-simbolo svg", "y", { duration: 0.9, ease: "power3" });
      const mover = seguro!((e: PointerEvent) => {
        x((e.clientX / innerWidth - 0.5) * -36);
        y((e.clientY / innerHeight - 0.5) * -36);
      }) as (e: PointerEvent) => void;
      addEventListener("pointermove", mover);
      return () => removeEventListener("pointermove", mover);
    },
    { scope: tela },
  );
  return (
    <main className="capa" ref={tela}>
      <div className="capa-simbolo"><Simbolo /></div>
      <p className="capa-topo rotulo">
        <span>LETZ Hybrid Club</span>
        {topo && <span>{topo}</span>}
      </p>
      <div className="capa-miolo">
        <h1 ref={tituloRef} tabIndex={-1} className="titulo capa-titulo" style={{ "--letras": Math.max(...linhas.map((l) => l.length)) } as CSSProperties}>
          {linhas.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </h1>
        {children}
      </div>
    </main>
  );
}
