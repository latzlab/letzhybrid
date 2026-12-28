"use client";
import { createContext, useContext } from "react";
import type { Arquivo, Dados, Erros } from "@/lib/cadastro";

export type Ctx = {
  convite: string;
  equipe: boolean;
  d: Dados;
  mudar: (parte: Partial<Dados> | ((d: Dados) => Partial<Dados>)) => void;
  erros: Erros;
  tocar: (campo: string) => void;
  arquivos: Arquivo[];
  setArquivos: React.Dispatch<React.SetStateAction<Arquivo[]>>;
};
export const Contexto = createContext<Ctx | null>(null);
export function useCadastro() {
  const c = useContext(Contexto);
  if (!c) throw new Error("Fora do cadastro");
  return c;
}
export class Recusa extends Error {
  constructor(mensagem: string, readonly status: number) {
    super(mensagem);
  }
}
export async function chamar<T>(convite: string, url: string, opcoes: RequestInit = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      ...opcoes,
      headers: { "x-convite": convite, ...(opcoes.body ? { "content-type": "application/json" } : {}) },
    });
  } catch {
    throw new Error("Sem conexão. Confira a internet e tente de novo.");
  }
  if (r.status === 204) return undefined as T;
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Recusa(corpo.erro ?? "Algo falhou do nosso lado. Tente de novo.", r.status);
  return corpo;
}
