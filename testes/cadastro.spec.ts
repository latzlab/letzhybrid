import type { Page } from "@playwright/test";
import { codigo, expect, png, sql, test } from "./apoio";

// O armazenamento fica em outro continente: envio de arquivo pode levar alguns segundos.
const ENVIO = { timeout: 25_000 };
const foto = (name: string) => ({ name, mimeType: "image/png", buffer: png() });

const SENHA = "corrida-de-teste-8";
async function criarSenha(page: Page, email: string) {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Crie uma senha").fill(SENHA);
  await page.getByRole("button", { name: "Criar senha e começar" }).click();
  await expect(page.getByRole("heading", { name: "Etapa 1 de 8: Você" })).toBeVisible({ timeout: 15_000 });
}
async function passarToken(page: Page) {
  await page.goto("/");
  await page.getByLabel("Token").fill(process.env.ENTRADA_TOKEN!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByLabel("Seu nome")).toBeVisible();
}

test("cadastro completo, do link ao banco", async ({ page, atleta }) => {
  await page.route("**/api/cep/*", (r) => r.fulfill({ json: { rua: "Avenida Paulista", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" } }));
  await page.goto(atleta.link);
  // Apresentação: percurso, separação e senha
  await page.getByRole("button", { name: "Vamos" }).click();
  await page.getByLabel("Ver cada etapa").fill("5");
  await expect(page.locator(".pc-nome")).toHaveText("Provas");
  await page.getByRole("button", { name: "Continuar" }).click();
  for (const item of await page.getByRole("checkbox").all()) await item.check();
  await expect(page.getByText("Tudo separado.")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("E-mail").fill("primeiro@exemplo.com");
  await page.getByLabel("Crie uma senha").fill("curta");
  await page.getByRole("button", { name: "Criar senha e começar" }).click();
  await expect(page.getByText("A senha precisa de 8 caracteres")).toBeVisible();
  await criarSenha(page, "Primeiro@Exemplo.com");
  await expect(page).toHaveURL(`/a/${codigo(atleta.id, 2)}#etapa-1`);

  // 1 · Você. Continuar sem preencher mostra o que falta.
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Envie sua foto de perfil.")).toBeVisible();
  await page.locator('[data-campo="perfil"]').setInputFiles(foto("rosto.png"));
  await expect(page.getByAltText("Sua foto de perfil")).toBeVisible(ENVIO);
  await expect(page.getByLabel("Nome completo")).toHaveValue("Teste Automático");
  await page.getByLabel("Nascimento").fill("08031994");
  await page.getByRole("radio", { name: "Masculino" }).check();
  await expect(page.getByLabel("E-mail")).toHaveValue("primeiro@exemplo.com");
  await page.getByLabel("E-mail").fill("Atleta@Exemplo.com");
  await page.getByLabel("WhatsApp").fill("11987654321");
  await expect(page.getByLabel("WhatsApp")).toHaveValue("(11) 98765-4321");
  await page.getByLabel("Instagram").fill("https://instagram.com/atleta.teste/");
  await expect(page.getByLabel("Instagram")).toHaveValue("atleta.teste");
  await page.getByRole("button", { name: "Continuar" }).click();

  // 2 · Endereço pelo CEP
  await page.getByLabel("CEP").pressSequentially("01310100");
  await expect(page.getByLabel("Rua")).toHaveValue("Avenida Paulista");
  await expect(page.getByLabel("Estado")).toHaveValue("SP");
  await page.getByLabel("Número", { exact: true }).fill("1578");
  await page.getByRole("button", { name: "Continuar" }).click();

  // 3 · Medidas
  await page.getByLabel("Altura").pressSequentially("1,78");
  await expect(page.getByLabel("Altura")).toHaveValue("178");
  await page.getByLabel("Peso").fill("78,5");
  for (const [grupo, valor] of [["Corte", "Masculino"], ["Camiseta", "M"], ["Short", "G"], ["Tênis", "42"]])
    await page.getByRole("group", { name: grupo }).getByRole("radio", { name: valor, exact: true }).check();
  await page.getByRole("button", { name: "Continuar" }).click();

  // 4 · História
  await page.getByLabel("Você em uma frase").fill("Treino às 6h.");
  await page.getByRole("button", { name: "Continuar" }).click();

  // 5 · Provas
  await page.getByRole("button", { name: "Adicionar prova", exact: true }).click();
  await page.getByLabel("Prova", { exact: true }).fill("HYROX São Paulo");
  await page.getByLabel("Formato").selectOption("Individual Pro");
  await page.getByLabel("Data").fill("12092026");
  await page.getByLabel("Tempo").pressSequentially("10530");
  await expect(page.getByLabel("Tempo")).toHaveValue("1:05:30");
  await page.getByRole("button", { name: "Continuar" }).click();

  // 6 · Números
  await page.getByLabel("SkiErg").pressSequentially("402");
  await page.getByLabel("Agachamento").fill("142,5");
  await page.getByRole("button", { name: "Continuar" }).click();

  // 7 · Conteúdo: vários arquivos de uma vez, remover um
  await page.locator('input[type="file"][accept*="image/jpeg"]').setInputFiles([foto("a.png"), foto("b.png"), foto("c.png")]);
  await expect(page.locator(".galeria li")).toHaveCount(3, ENVIO);
  await page.getByRole("button", { name: /^Remover/ }).first().click();
  await expect(page.locator(".galeria li")).toHaveCount(2, ENVIO);
  await page.getByRole("button", { name: "Adicionar marca" }).click();
  await page.getByLabel("Marca", { exact: true }).fill("Marca Fictícia");
  await page.getByRole("button", { name: "Continuar" }).click();

  // 8 · Fechar
  await page.getByRole("button", { name: "Enviar cadastro" }).click();
  await expect(page.getByText("Faltam 2 campos para conferir.")).toBeVisible();
  await page.getByRole("radio", { name: "Autorizo", exact: true }).check();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Enviar cadastro" }).click();
  await expect(page.getByRole("heading", { name: /CHAMPZ/ })).toBeVisible();

  const [a] = await sql`select *, nascimento::text as nasc from atletas where id = ${atleta.id}`;
  expect(a).toMatchObject({
    situacao: "enviado", nome: "Teste Automático", nasc: "1994-03-08", email: "atleta@exemplo.com", telefone: "11987654321",
    instagram: "atleta.teste", cep: "01310100", numero: "1578", uf: "SP", altura_cm: 178, peso_kg: "78.5", camiseta: "M",
    short: "G", tenis: 42, autoriza_imagem: true,
  });
  const provas = await sql`select evento, data::text, tempo_segundos from provas where atleta_id = ${atleta.id}`;
  expect(provas).toEqual([{ evento: "HYROX São Paulo", data: "2026-09-12", tempo_segundos: 3930 }]);
  const recordes = await sql`select chave, segundos, quilos from recordes where atleta_id = ${atleta.id} order by chave`;
  expect(recordes).toEqual([
    { chave: "agachamento", segundos: null, quilos: "142.5" },
    { chave: "skierg", segundos: 242, quilos: null },
  ]);
  expect(await sql`select marca from parceiros where atleta_id = ${atleta.id}`).toEqual([{ marca: "Marca Fictícia" }]);
  expect(await sql`select tipo, aceito from consentimentos where atleta_id = ${atleta.id} order by tipo`).toEqual([
    { tipo: "dados", aceito: true }, { tipo: "imagem", aceito: true },
  ]);

  // Editar e enviar de novo não duplica nada.
  const r = await page.request.post("/api/cadastro/enviar", { headers: { "x-convite": codigo(atleta.id, 2) }, data: a.rascunho });
  expect(r.ok()).toBeTruthy();
  expect((await sql`select count(*)::int as n from provas where atleta_id = ${atleta.id}`)[0].n).toBe(1);
});

test("salva sozinho e volta de onde parou", async ({ page, atleta }) => {
  await page.goto(`${atleta.link}#etapa-4`);
  await page.getByLabel("Você em uma frase").fill("Texto que não pode sumir.");
  await expect(page.getByRole("status")).toHaveText("Salvo");
  await page.reload();
  await expect(page.getByLabel("Você em uma frase")).toHaveValue("Texto que não pode sumir.");
});

test("sem internet, avisa e salva quando ela volta", async ({ page, atleta }) => {
  await page.goto(`${atleta.link}#etapa-4`);
  await page.route("**/api/cadastro", (r) => r.abort());
  await page.getByLabel("Você em uma frase").fill("Escrito sem sinal.");
  await expect(page.getByRole("status")).toHaveText("Sem conexão");
  await page.unroute("**/api/cadastro");
  await expect(page.getByRole("status")).toHaveText("Salvo", { timeout: 12_000 });
  const [a] = await sql`select rascunho->>'bioCurta' as bio from atletas where id = ${atleta.id}`;
  expect(a.bio).toBe("Escrito sem sinal.");
});

test("CEP real, CEP que não existe e busca fora do ar", async ({ page, atleta }) => {
  await page.goto(`${atleta.link}#etapa-2`);
  await page.getByLabel("CEP").pressSequentially("01310100");
  await expect(page.getByLabel("Rua")).toHaveValue(/Paulista/, { timeout: 12_000 });
  await page.getByLabel("CEP").fill("");
  await page.getByLabel("CEP").pressSequentially("99999999");
  await expect(page.getByText("CEP não encontrado.")).toBeVisible({ timeout: 12_000 });
  await page.route("**/api/cep/*", (r) => r.fulfill({ status: 503, json: { erro: "A busca de CEP está fora do ar. Preencha o endereço à mão." } }));
  await page.getByLabel("CEP").fill("");
  await page.getByLabel("CEP").pressSequentially("70040010");
  await expect(page.getByText("Preencha o endereço à mão.")).toBeVisible();
});

test("nenhuma tela passa da largura", async ({ page, atleta }) => {
  await page.goto(atleta.link);
  for (let i = 0; i <= 8; i++) {
    if (i) await page.goto(`${atleta.link}#etapa-${i}`);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra, `tela ${i}`).toBeLessThanOrEqual(0);
  }
  await page.goto("/");
  await page.goto(atleta.link);
  for (const botao of ["Vamos", "Continuar", "Continuar", ""]) {
    // A tela corta o que passa, então mede cada texto e campo.
    await expect.poll(() => page.evaluate(() => {
      const direita = [...document.querySelectorAll("main h1 span, main input, main button, main p")].map((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return Math.max(r.getBoundingClientRect().right, e.matches("input, button") ? e.getBoundingClientRect().right : 0);
      });
      return Math.round(Math.max(...direita) - innerWidth);
    }), `apresentação antes de ${botao}`).toBeLessThanOrEqual(0);
    if (botao) await page.getByRole("button", { name: botao }).click();
  }
});

test.describe("segurança", () => {
  test("link errado, trocado ou de outra pessoa não abre", async ({ request, atleta }) => {
    const falso = `${atleta.convite.slice(0, -4)}AAAA`;
    expect((await request.get(`/a/${falso}`)).status()).toBe(404);
    expect((await request.put("/api/cadastro", { headers: { "x-convite": falso }, data: {} })).status()).toBe(401);
    await sql`update atletas set link_versao = 2 where id = ${atleta.id}`;
    expect((await request.get(atleta.link)).status()).toBe(404);
    expect((await request.get(`/a/${codigo(atleta.id, 2)}`)).status()).toBe(200);
  });

  test("arquivo: tipo, tamanho, dono e endereço assinado", async ({ request, atleta }) => {
    const headers = { "x-convite": atleta.convite };
    const pedir = (data: object) => request.post("/api/arquivos", { headers, data });
    expect((await pedir({ categoria: "foto", nome: "x.svg", tamanho: 10 })).status()).toBe(400);
    expect((await pedir({ categoria: "outro", nome: "x.html", tamanho: 10 })).status()).toBe(400);
    expect((await pedir({ categoria: "video", nome: "x.mp4", tamanho: 600 * 1024 * 1024 })).status()).toBe(400);

    // Mandar mais do que o combinado é recusado e não fica guardado.
    const curto = await (await pedir({ categoria: "foto", nome: "x.png", tamanho: 70 })).json();
    const enviar = (para: string, tipo: string, data: Buffer) => request.put(para, { headers: { "content-type": tipo }, data });
    expect((await enviar(curto.enviarPara, curto.tipo, png(5000))).ok()).toBeTruthy();
    expect((await request.post(`/api/arquivos/${curto.id}/concluir`, { headers })).status()).toBe(400);

    const certo = await (await pedir({ categoria: "foto", nome: "x.png", tamanho: 70 })).json();
    expect((await enviar(certo.enviarPara, "text/html", Buffer.from("<script>"))).ok()).toBeFalsy();
    expect((await enviar(certo.enviarPara, certo.tipo, png())).ok()).toBeTruthy();
    expect((await enviar(certo.enviarPara, certo.tipo, png())).ok()).toBeFalsy(); // o endereço vale uma vez só
    const salvo = await (await request.post(`/api/arquivos/${certo.id}/concluir`, { headers })).json();
    expect((await request.get(salvo.url)).headers()["content-type"]).toBe("image/png");
    expect((await request.get(salvo.url, { headers: { range: "bytes=0-9" } })).status()).toBe(206);
    expect((await request.get(`/api/arquivos/${certo.id}`)).status()).toBe(403);

    const [outro] = await sql`insert into atletas (nome_convite) values ('Teste Outro') returning id`;
    const deOutro = { "x-convite": codigo(outro.id) };
    expect((await request.delete(`/api/arquivos/${certo.id}`, { headers: deOutro })).status()).toBe(404);
    await sql`delete from atletas where id = ${outro.id}`;
  });

  test("painel pede senha em todas as páginas", async ({ page, atleta }) => {
    expect((await page.request.get("/painel/planilha")).status()).toBe(401);
    for (const url of ["/painel", `/painel/${atleta.id}`]) {
      await page.goto(url);
      await expect(page).toHaveURL(/\/painel\/entrar/);
    }
  });
});

test("painel: entrar, ver a ficha e baixar a planilha", async ({ page, atleta }) => {
  await sql`update atletas set situacao = 'preenchendo', rascunho = ${JSON.stringify({ nome: "Teste Automático", bioCurta: "=1+1", cidade: "Goiânia" })}::jsonb where id = ${atleta.id}`;
  await page.goto("/painel");
  await page.getByLabel("Senha da equipe").fill(process.env.PAINEL_SENHA!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Visão geral", exact: true })).toBeVisible();
  await page.goto("/painel/atletas");
  const linha = page.getByRole("row").filter({ has: page.locator(`a[href="/painel/${atleta.id}"]`) });
  await expect(linha.getByText("Preenchendo")).toBeVisible();
  await page.goto(`/painel/${atleta.id}`);
  await expect(page.getByText("=1+1")).toBeVisible();
  const planilha = await (await page.request.get("/painel/planilha")).text();
  expect(planilha).toContain(`"'=1+1"`);
  expect(planilha).toContain("Goiânia");
});

test("capa: token escondido, busca pelo nome e cadastro certo", async ({ page, atleta }) => {
  await page.goto("/");
  expect(await page.content()).not.toContain("Teste Automático");
  expect(await page.getByLabel("Token").evaluate((e) => getComputedStyle(e).getPropertyValue("-webkit-text-security"))).toBe("disc");
  await page.getByLabel("Token").fill("000000");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Token incorreto.")).toBeVisible();
  await passarToken(page);

  const meu = page.locator(`button[value="${atleta.id}"]`);
  await expect(meu).toBeVisible();
  await page.getByLabel("Seu nome").fill("automatico TESTE"); // sem acento e fora de ordem
  await expect(meu).toBeVisible();
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);

  // O token do time não abre o painel.
  expect((await page.request.get("/painel/planilha")).status()).toBe(401);

  await meu.click();
  await expect(page).toHaveURL(atleta.link);
  await expect(page.getByRole("button", { name: "Vamos" })).toBeVisible();
});

test("nome fora da lista cria um cadastro do zero", async ({ page }) => {
  const letras = Array.from({ length: 10 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");
  const nome = `Teste Novo ${letras}`;
  await passarToken(page);
  await page.getByLabel("Seu nome").fill(nome);
  await expect(page.getByText("Este nome ainda não está na lista.")).toBeVisible();
  await page.getByRole("button", { name: `Criar meu cadastro como ${nome}` }).click();
  await expect(page.getByRole("button", { name: "Vamos" })).toBeVisible({ timeout: 15_000 });
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(nome.toUpperCase());
  await expect(page.locator(".nomes li")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Criar meu cadastro/ })).toHaveCount(0);
  const criados = await sql`delete from atletas where nome_convite = ${nome} returning situacao`;
  expect(criados).toEqual([{ situacao: "convidado" }]);
});

test("login: e-mail, WhatsApp e senha protegendo o nome", async ({ page, atleta, browser }) => {
  const email = `teste-${atleta.id}@exemplo.com`;
  await page.goto(atleta.link);
  await page.getByRole("button", { name: "Vamos" }).click();
  await page.getByRole("button", { name: "Pular apresentação" }).click();
  await criarSenha(page, email);
  const [conta] = await sql`select senha_hash, whatsapp_convite from atletas where id = ${atleta.id}`;
  expect(conta.senha_hash).not.toContain(SENHA);

  // O link antigo deixa de valer, e o nome na lista passa a pedir senha.
  const contexto = await browser.newContext();
  const outra = await contexto.newPage();
  expect((await outra.request.get(atleta.link)).status()).toBe(404);
  await passarToken(outra);
  await outra.locator(`button[value="${atleta.id}"]`).click();
  await expect(outra).toHaveURL("/");
  await outra.getByLabel("Senha", { exact: true }).fill("senha-de-outro");
  await outra.getByRole("button", { name: "Entrar" }).click();
  await expect(outra.getByText("Senha incorreta.")).toBeVisible();

  // Login pela capa, sem token.
  await contexto.clearCookies();
  await outra.goto("/");
  await outra.getByRole("button", { name: "Já tenho cadastro" }).click();
  await outra.getByLabel("E-mail ou WhatsApp").fill(email);
  await outra.getByLabel("Senha", { exact: true }).fill("errada-mesmo");
  await outra.getByRole("button", { name: "Entrar" }).click();
  await expect(outra.getByText("não conferem")).toBeVisible();
  await expect(outra.getByLabel("E-mail ou WhatsApp")).toHaveValue(email);
  await outra.getByLabel("Senha", { exact: true }).fill(SENHA);
  await outra.getByRole("button", { name: "Entrar" }).click();
  await expect(outra.getByRole("button", { name: /Continuar na etapa/ })).toBeVisible({ timeout: 15_000 });
  await expect(outra).toHaveURL(`/a/${codigo(atleta.id, 2)}`);

  // Trocar a senha e entrar pelo WhatsApp.
  await outra.getByRole("button", { name: "Trocar senha" }).click();
  await outra.getByLabel("Senha nova").fill("outra-senha-9");
  await outra.getByRole("button", { name: "Guardar senha" }).click();
  await expect(outra).toHaveURL(`/a/${codigo(atleta.id, 3)}`, { timeout: 15_000 });
  await outra.getByRole("link", { name: "Sair" }).click();
  await outra.getByRole("button", { name: "Já tenho cadastro" }).click();
  await outra.getByLabel("E-mail ou WhatsApp").fill(conta.whatsapp_convite.slice(2));
  await outra.getByLabel("Senha", { exact: true }).fill("outra-senha-9");
  await outra.getByRole("button", { name: "Entrar" }).click();
  await expect(outra.getByRole("button", { name: /Continuar na etapa/ })).toBeVisible({ timeout: 15_000 });
  await contexto.close();
});
