import type { Page } from "@playwright/test";
import { expect, png, sql, test } from "./apoio";

const PREENCHIDO = { nome: "Teste Automático", apelido: "Auto", cidade: "Goiânia", bioCurta: "Treino às 6h." };
async function entrarNoPainel(page: Page) {
  await page.goto("/painel/entrar");
  await page.getByLabel("Senha da equipe").fill(process.env.PAINEL_SENHA!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Time", exact: true })).toBeVisible();
}
const preencher = (id: string, dados: object = PREENCHIDO) =>
  sql`update atletas set situacao = 'preenchendo', rascunho = ${JSON.stringify(dados)}::jsonb where id = ${id}`;
const rascunho = async (id: string) => (await sql`select rascunho from atletas where id = ${id}`)[0].rascunho;
const linhaDe = (page: Page, id: string) => page.getByRole("row").filter({ has: page.locator(`a[href="/painel/${id}"]`) });

test("acompanhar: etapa em que está, filtros e busca", async ({ page, atleta }) => {
  await preencher(atleta.id);
  const aviso = (etapa: number) => page.request.post("/api/cadastro/etapa", { headers: { "x-convite": atleta.convite }, data: { etapa } });
  expect((await aviso(6)).status()).toBe(204);
  expect((await aviso(99)).status()).toBe(400);
  await entrarNoPainel(page);
  const linha = linhaDe(page, atleta.id);
  await expect(linha.getByText("6 · Números")).toBeVisible();
  await expect(linha.getByText("Com a página aberta")).toBeVisible();

  await page.getByLabel("Buscar nome").fill("automatico teste");
  await expect(linha).toBeVisible();
  await page.getByLabel("Está na etapa").selectOption("6");
  await expect(linha).toBeVisible();
  await page.getByRole("button", { name: /^Preenchendo/ }).click();
  await expect(linha).toBeVisible();
  await page.getByLabel("Falta completar").selectOption("2");
  await expect(linha).toBeVisible();
  await expect(page).toHaveURL(/etapa=6/);

  // Voltar da ficha mantém os filtros.
  await linha.getByRole("link", { name: "Ver" }).click();
  await expect(page.getByRole("heading", { name: "Auto", exact: true })).toBeVisible();
  await expect(page.getByText("Está aqui agora")).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel("Está na etapa")).toHaveValue("6");
  // O botão busca os dados novos e mantém os filtros.
  await sql`update atletas set rascunho = rascunho || '{"nome":"Teste Automático Dois"}'::jsonb where id = ${atleta.id}`;
  await page.getByRole("button", { name: "Atualizar", exact: true }).click();
  await expect(linha.getByText("Teste Automático Dois")).toBeVisible();
  await expect(page.getByLabel("Está na etapa")).toHaveValue("6");
  await expect(page.getByRole("button", { name: /^Preenchendo/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Enviado/ }).click();
  await expect(linha).toHaveCount(0);
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await expect(linha).toBeVisible();
  await expect(page.getByLabel("Buscar nome")).toHaveValue("");
});

test("editar pela equipe, sem apagar o que o atleta escreve", async ({ page, atleta, browser }) => {
  await preencher(atleta.id);
  await entrarNoPainel(page);
  await page.goto(`/painel/${atleta.id}`);
  await page.getByRole("link", { name: "Editar etapa 4, História" }).click();
  await expect(page.getByRole("heading", { name: "Etapa 4 de 8: História" })).toBeVisible();
  await expect(page.getByLabel("Você em uma frase")).toHaveValue("Treino às 6h.");

  // O atleta mexe em outro campo ao mesmo tempo, em outro aparelho.
  const contexto = await browser.newContext();
  const doAtleta = await contexto.request.put("/api/cadastro", { headers: { "x-convite": atleta.convite }, data: { cidade: "Anápolis" } });
  expect(doAtleta.status()).toBe(200);
  await contexto.close();

  await page.getByLabel("Você em uma frase").fill("Corrigido pela equipe.");
  await expect.poll(async () => (await rascunho(atleta.id)).bioCurta).toBe("Corrigido pela equipe.");
  expect(await rascunho(atleta.id)).toMatchObject({ cidade: "Anápolis", nome: "Teste Automático" });

  // A equipe não autoriza nem envia no lugar do atleta.
  const equipe = { "x-convite": `equipe:${atleta.id}` };
  await page.request.put("/api/cadastro", { headers: equipe, data: { autorizaDados: true, autorizaImagem: "sim" } });
  expect((await rascunho(atleta.id)).autorizaDados ?? false).toBe(false);
  expect((await page.request.post("/api/cadastro/enviar", { headers: equipe, data: { usarSalvo: true } })).status()).toBe(403);

  await page.goto(`/revisar/${atleta.id}#etapa-8`);
  await page.getByRole("button", { name: "Concluir revisão" }).click();
  await expect(page).toHaveURL(`/painel/${atleta.id}`, { timeout: 15_000 });
  await expect(page.getByText("Revisado", { exact: true })).toBeVisible();
  await expect(page.getByText("A equipe editou em")).toBeVisible();
  // A página acabou de abrir: antes de o React assumir o botão, o clique não faz nada.
  const desfazer = page.getByRole("button", { name: "Desfazer revisão" });
  await expect.poll(() => desfazer.evaluate((e) => Object.keys(e).some((k) => k.startsWith("__reactProps")))).toBe(true);
  await desfazer.click();
  await expect(page.getByRole("button", { name: "Marcar como revisado" })).toBeVisible();
});

test("pausar e ativar", async ({ page, atleta }) => {
  await preencher(atleta.id);
  await entrarNoPainel(page);
  await page.goto(`/painel/${atleta.id}`);
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Pausar" }).click();
  await expect(page.getByText("Pausado", { exact: true })).toBeVisible();
  const salvar = () => page.request.put("/api/cadastro", { headers: { "x-convite": atleta.convite }, data: { cidade: "X" } });
  expect((await salvar()).status()).toBe(401);
  await page.goto(atleta.link);
  await expect(page.getByRole("heading", { name: "CADASTRO PAUSADO." })).toBeVisible();
  await page.goto(`/painel/${atleta.id}`);
  await page.getByRole("button", { name: "Ativar" }).click();
  await expect(page.getByRole("button", { name: "Pausar" })).toBeVisible();
  expect((await salvar()).status()).toBe(200);
});

test("excluir pede o nome e apaga também os arquivos", async ({ page, atleta }) => {
  const headers = { "x-convite": atleta.convite };
  const f = await (await page.request.post("/api/arquivos", { headers, data: { categoria: "foto", nome: "x.png", tamanho: 70 } })).json();
  expect((await page.request.put(f.enviarPara, { headers: { "content-type": f.tipo }, data: png() })).ok()).toBeTruthy();
  const { url } = await (await page.request.post(`/api/arquivos/${f.id}/concluir`, { headers })).json();
  expect((await page.request.get(url)).status()).toBe(200);
  const [{ chave }] = await sql`select chave from arquivos where id = ${f.id}`;

  await entrarNoPainel(page);
  await page.goto(`/painel/${atleta.id}`);
  await page.getByRole("button", { name: "Excluir cadastro" }).click();
  await page.getByLabel("para confirmar").fill("Outro Nome");
  await page.getByRole("button", { name: "Excluir de vez" }).click();
  await expect(page.getByText("O nome digitado não confere.")).toBeVisible();
  expect(await sql`select 1 from atletas where id = ${atleta.id}`).toHaveLength(1);
  await page.getByLabel("para confirmar").fill("teste automatico");
  await page.getByRole("button", { name: "Excluir de vez" }).click();
  await expect(page).toHaveURL("/painel", { timeout: 20_000 });
  expect(await sql`select 1 from atletas where id = ${atleta.id}`).toHaveLength(0);
  const segredo = process.env.SUPABASE_CHAVE_SECRETA!;
  const resto = await fetch(`${process.env.SUPABASE_URL}/storage/v1/object/info/${process.env.SUPABASE_BUCKET}/${chave}`, {
    headers: { apikey: segredo, authorization: `Bearer ${segredo}` },
  });
  expect(resto.ok).toBe(false);
});

test("acesso da equipe só com a sessão do painel", async ({ page, request, atleta }) => {
  const headers = { "x-convite": `equipe:${atleta.id}` };
  expect((await request.put("/api/cadastro", { headers, data: { cidade: "X" } })).status()).toBe(401);
  expect((await request.post("/api/arquivos", { headers, data: { categoria: "foto", nome: "x.png", tamanho: 70 } })).status()).toBe(401);
  await page.goto(`/revisar/${atleta.id}`);
  await expect(page).toHaveURL(/\/painel\/entrar/);
});

test("painel não passa da largura da tela", async ({ page, atleta }) => {
  await preencher(atleta.id);
  await entrarNoPainel(page);
  for (const url of ["/painel", `/painel/${atleta.id}`, `/revisar/${atleta.id}#etapa-6`]) {
    await page.goto(url);
    await expect(page.locator("h1, h2").first()).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra, url).toBeLessThanOrEqual(0);
  }
});
