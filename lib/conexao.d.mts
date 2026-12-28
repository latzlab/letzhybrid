import type { Pool, QueryConfig } from "pg";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Linhas = any[];
export function abrirBanco(url?: string): Pool;
export function criarSql(pool: Pool): {
  (partes: TemplateStringsArray, ...valores: unknown[]): Promise<Linhas>;
  pedido(partes: TemplateStringsArray, ...valores: unknown[]): QueryConfig;
  transacao(pedidos: QueryConfig[]): Promise<Linhas[]>;
};
