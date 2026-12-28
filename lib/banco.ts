import "server-only";
import { abrirBanco, criarSql } from "./conexao.mjs";

// No desenvolvimento o arquivo recarrega a cada mudança; guardar o pool evita abrir conexões demais.
const guardado = globalThis as unknown as { bancoLhc?: ReturnType<typeof abrirBanco> };
export const sql = criarSql((guardado.bancoLhc ??= abrirBanco()));
