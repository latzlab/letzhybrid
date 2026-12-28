"use client";
import { useState } from "react";
import type { Arquivo } from "@/lib/cadastro";

// As fotos vêm no tamanho original: mostrar aos poucos poupa os dados de quem abre no celular.
const POR_VEZ = 6;

export function Galeria({ arquivos }: { arquivos: Arquivo[] }) {
  const [quantos, setQuantos] = useState(POR_VEZ);
  const resta = arquivos.length - quantos;
  return (
    <>
      <ul className="pf-galeria">
        {arquivos.slice(0, quantos).map((f, i) => (
          <li key={f.id}>
            {f.categoria === "video" ? (
              <video src={`${f.url}#t=0.1`} controls preload="metadata" playsInline aria-label={`Vídeo ${i + 1}`} />
            ) : (
              <a href={f.url} target="_blank" rel="noreferrer" aria-label={`Abrir foto ${i + 1}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt="" loading="lazy" decoding="async" />
              </a>
            )}
          </li>
        ))}
      </ul>
      {resta > 0 && (
        <button type="button" className="botao contorno pf-mais" onClick={() => setQuantos(quantos + POR_VEZ * 2)}>
          Mostrar mais {Math.min(resta, POR_VEZ * 2)} de {resta}
        </button>
      )}
    </>
  );
}
