import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export function assinar(uso: string, texto: string) {
  const segredo = process.env.LINK_SEGREDO;
  if (!segredo || segredo.length < 32) throw new Error("Falta LINK_SEGREDO, com 32 caracteres ou mais");
  return createHmac("sha256", segredo).update(`${uso}\n${texto}`).digest();
}
export function iguais(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}
