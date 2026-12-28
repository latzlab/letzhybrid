export const erro = (mensagem: string, status = 400) => Response.json({ erro: mensagem }, { status });
export const LINK_INVALIDO = "Este link não vale mais. Peça um novo para a equipe.";
