"use client";
import { type ReactNode, useEffect, useRef } from "react";
import { gsap, parado, useGSAP } from "@/componentes/movimento";

/** Entrada da primeira tela do perfil e das barras das estações, uma vez só. */
export function Abertura({ children }: { children: ReactNode }) {
  const tela = useRef<HTMLDivElement>(null);
  // Voltar da edição pelo botão do navegador pode mostrar a página guardada: busca de novo.
  useEffect(() => {
    const voltou = (e: PageTransitionEvent) => e.persisted && location.reload();
    addEventListener("pageshow", voltou);
    return () => removeEventListener("pageshow", voltou);
  }, []);
  useGSAP(
    (_, seguro) => {
      if (parado()) return;
      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .fromTo(".pf-nome span", { autoAlpha: 0, yPercent: 60, clipPath: "inset(-25% -5% 100% -5%)" }, { autoAlpha: 1, yPercent: 0, clipPath: "inset(-25% -5% -25% -5%)", duration: 0.8, stagger: 0.09, clearProps: "transform,clipPath" }, 0)
        .fromTo(".pf-retrato > *", { scale: 1.08 }, { scale: 1, duration: 1.2, ease: "expo.out", clearProps: "transform" }, 0);
      const barras = tela.current!.querySelector(".pf-estacoes");
      if (!barras) return;
      gsap.set(".pf-barra i", { scaleX: 0 });
      const crescer = seguro!(() => gsap.to(".pf-barra i", { scaleX: 1, duration: 0.7, ease: "power3.out", stagger: 0.05 }));
      const olho = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        olho.disconnect();
        crescer();
      }, { threshold: 0.25 });
      olho.observe(barras);
      return () => olho.disconnect();
    },
    { scope: tela },
  );
  return <div className="pf" ref={tela}>{children}</div>;
}
