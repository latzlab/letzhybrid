import "server-only";
import { criarPorta } from "./porta";

/** Token que o time usa na capa para chegar à lista de nomes. */
export const entrada = criarPorta({ uso: "entrada", variavel: "ENTRADA_TOKEN", minimo: 6, incorreta: "Token incorreto." });
