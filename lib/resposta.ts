export const erro = (mensagem: string, status = 400) => Response.json({ erro: mensagem }, { status });
export const LINK_INVALIDO = "Este cadastro não está aberto para edição. Entre de novo pela página inicial ou fale com a equipe.";
