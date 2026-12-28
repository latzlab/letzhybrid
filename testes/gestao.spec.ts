import type { Page } from "@playwright/test";
import { randomInt } from "node:crypto";
import { entrarNoPainel, expect, pronto, sql, test } from "./apoio";

const prova = (dados: object) => ({ evento: "", modalidade: "HYROX", categoria: "", data: "", cidade: "", parceiro: "", tempo: "", posicaoGeral: "", posicaoIdade: "", link: "", ...dados });
const gravar = (id: string, dados: object, situacao = "preenchendo") =>
  sql`update atletas set situacao = ${situacao}, rascunho = ${JSON.stringify(dados)}::jsonb where id = ${id}`;
const celular = (page: Page) => page.viewportSize()!.width <= 1024;
/** Devolve o menu visível: fixo no computador, gaveta no celular. */
async function abrirMenu(page: Page) {
  if (!celular(page)) return page.getByRole("complementary");
  const botao = page.getByRole("button", { name: "Menu", exact: true });
  await pronto(botao);
  await botao.click();
  const gaveta = page.getByRole("dialog", { name: "Menu" });
  await expect(gaveta).toBeVisible();
  return gaveta;
}

test("menu lateral: submenu, navegação e recolher", async ({ page }) => {
  await entrarNoPainel(page);
  let menu = await abrirMenu(page);
  const abrir = menu.getByRole("button", { name: "Opções de Atletas" });
  await pronto(abrir);
  await expect(abrir).toHaveAttribute("aria-expanded", "false");
  await abrir.click();
  await menu.getByRole("link", { name: /^Preenchendo/ }).click();
  await expect(page).toHaveURL("/painel/atletas?situacao=preenchendo");
  await expect(page.getByRole("group", { name: "Situação" }).getByRole("button", { name: /^Preenchendo/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCount(0);

  for (const nome of ["Perfis", "Acessos", "Provas", "Uniformes", "Visão geral"]) {
    menu = await abrirMenu(page);
    await menu.getByRole("link", { name: nome, exact: true }).click();
    await expect(page.getByRole("heading", { name: nome, level: 1 })).toBeVisible();
  }
  if (celular(page)) {
    await abrirMenu(page);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCount(0);
    return;
  }
  // Recolhido, o menu continua assim depois de recarregar, e os nomes seguem acessíveis.
  await page.getByRole("button", { name: "Recolher menu" }).click();
  await page.reload();
  expect((await page.getByRole("complementary").boundingBox())!.width).toBeLessThan(90);
  await page.getByRole("complementary").getByRole("link", { name: "Perfis" }).click();
  await expect(page.getByRole("heading", { name: "Perfis", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(page.getByRole("button", { name: "Recolher menu" })).toBeVisible();
});

test("busca acha por nome, e-mail, telefone e Instagram", async ({ page, atleta }) => {
  const marca = `zz${randomInt(100_000, 999_999)}`;
  const fone = String(randomInt(10_000_000, 99_999_999));
  await gravar(atleta.id, { nome: `Joãozinho ${marca}`, email: `${marca}@exemplo.com`, instagram: `@insta.${marca}`, telefone: `(62) 9${fone.slice(0, 4)}-${fone.slice(4)}` });
  await entrarNoPainel(page);
  const campo = page.getByRole("combobox", { name: "Buscar atleta" });
  await pronto(campo);
  const opcoes = page.getByRole("option");
  for (const texto of [`joaozinho ${marca}`, `${marca}@exemplo.com`, `@insta.${marca}`, `9${fone}`, fone.slice(1)]) {
    await campo.fill(texto);
    await expect(opcoes, texto).toHaveCount(1);
    await expect(opcoes).toContainText(`Joãozinho ${marca}`);
  }
  await campo.fill("ninguem com este nome 000");
  await expect(page.getByText("Ninguém com “ninguem com este nome 000”.")).toBeVisible();
  await campo.press("Escape");
  await expect(campo).toHaveValue("");
  if (!celular(page)) {
    await page.getByRole("heading", { level: 1 }).click();
    await page.keyboard.press("/");
    await expect(campo).toBeFocused();
    await expect(campo).toHaveValue("");
  }
  await campo.fill(marca);
  await expect(opcoes).toHaveCount(1);
  await campo.press("Enter");
  await expect(page).toHaveURL(`/painel/${atleta.id}`);
});

test("visão geral avisa o que falta, e o endereço antigo leva à lista", async ({ page, atleta }) => {
  await gravar(atleta.id, { nome: "Atleta Do Aviso" }, "enviado");
  // Enviado há bastante tempo: fica no topo da fila de revisão.
  await sql`update atletas set enviado_em = '2020-01-01', atualizado_em = '2020-01-01' where id = ${atleta.id}`;
  await entrarNoPainel(page);
  const aviso = page.getByRole("region", { name: "Precisa de você" }).getByRole("listitem").filter({ has: page.locator(`a[href="/painel/${atleta.id}"]`) });
  await expect(aviso).toContainText("Falta revisar.");
  await aviso.getByRole("link", { name: "Revisar", exact: true }).click();
  await expect(page).toHaveURL(`/painel/${atleta.id}`);
  const revisar = page.getByRole("button", { name: "Marcar como revisado" });
  await pronto(revisar);
  await revisar.click();
  await expect(page.getByRole("button", { name: "Desfazer revisão" })).toBeVisible();
  await page.goto("/painel");
  await expect(aviso).toHaveCount(0);

  await page.goto("/painel?situacao=preenchendo&etapa=6");
  await expect(page).toHaveURL("/painel/atletas?situacao=preenchendo&etapa=6");
});

test("novo atleta abre a ficha", async ({ page }) => {
  const nome = `Novo ${randomInt(100_000, 999_999)}`;
  await entrarNoPainel(page);
  const botao = page.getByRole("button", { name: "Novo atleta" });
  await pronto(botao);
  await botao.click();
  const janela = page.getByRole("dialog", { name: "Novo atleta" });
  await janela.getByLabel("Nome").fill(nome);
  try {
    await janela.getByRole("button", { name: "Criar convite" }).click();
    await expect(page.getByRole("heading", { name: nome, level: 1 })).toBeVisible({ timeout: 15_000 });
    await expect(janela).toBeHidden();
  } finally {
    await sql`delete from atletas where nome_convite = ${nome}`;
  }
});

test("acessos: zerar a senha derruba o link antigo e guarda as respostas", async ({ page, atleta }) => {
  const senha = await page.request.post("/api/acesso", { headers: { "x-convite": atleta.convite }, data: { email: `${atleta.id}@exemplo.com`, senha: "senha-de-teste-1" } });
  expect(senha.ok(), await senha.text()).toBeTruthy();
  const antes = (await sql`select senha_hash, link_versao, rascunho from atletas where id = ${atleta.id}`)[0];
  expect(antes.senha_hash).toBeTruthy();
  await entrarNoPainel(page);
  await page.goto("/painel/acessos?ver=senha");
  const linha = page.getByRole("row").filter({ has: page.locator(`a[href="/painel/${atleta.id}"]`) });
  await expect(linha.getByText(`${atleta.id}@exemplo.com`)).toBeVisible();
  const zerar = linha.getByRole("button", { name: "Zerar senha" });
  await pronto(zerar);
  page.on("dialog", (d) => d.accept());
  await zerar.click();
  await expect(linha).toHaveCount(0);
  const depois = (await sql`select senha_hash, link_versao, rascunho from atletas where id = ${atleta.id}`)[0];
  expect(depois).toEqual({ senha_hash: null, link_versao: antes.link_versao + 1, rascunho: antes.rascunho });
});

test("perfil pela equipe, provas e uniformes", async ({ page, atleta }) => {
  const evento = `Prova ${randomInt(100_000, 999_999)}`;
  await gravar(atleta.id, {
    nome: "Atleta Da Prova", apelido: "Provinha", camiseta: "M", camisetaCorte: "feminino", short: "P",
    alvos: [prova({ evento, data: "20/11/2099", categoria: "Dupla mista" })],
    provas: [prova({ evento: `${evento} antiga`, data: "10/05/2025", tempo: "1:05:30" })],
  });
  await entrarNoPainel(page);
  await page.goto("/painel/provas");
  await expect(page.getByRole("listitem").filter({ hasText: "20/11/2099" }).filter({ hasText: evento })).toContainText("Dupla mista");
  await expect(page.getByRole("row").filter({ hasText: `${evento} antiga` })).toContainText("1:05:30");

  await page.goto("/painel/uniformes");
  const medidas = page.getByRole("row").filter({ has: page.locator(`a[href="/painel/${atleta.id}"]`) });
  await expect(medidas.getByRole("cell")).toHaveText(["Atleta Da Prova", "Feminino", "M", "P", "Falta", "Editar"]);

  await page.goto("/painel/perfis?ver=semfoto");
  await page.locator(`.perfil-acoes a[href="/revisar/${atleta.id}/perfil"]`).click();
  await expect(page.getByRole("heading", { name: "Provinha", level: 1 })).toBeVisible();
  await expect(page.getByText("ainda não foi enviado")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Editar Provas" })).toHaveAttribute("href", `/revisar/${atleta.id}#etapa-5`);
  await page.getByRole("link", { name: "Voltar à ficha" }).click();
  await expect(page).toHaveURL(`/painel/${atleta.id}`);
});

test("sem a sessão do painel, nenhuma página abre nem mostra nomes", async ({ page, atleta }) => {
  await gravar(atleta.id, { nome: "Nome Sigiloso", email: "sigiloso@exemplo.com" });
  for (const url of ["/painel", "/painel/atletas", "/painel/acessos", "/painel/perfis", "/painel/provas", "/painel/uniformes", `/revisar/${atleta.id}/perfil`]) {
    const r = await page.goto(url);
    await expect(page, url).toHaveURL(/\/painel\/entrar/);
    expect(await r!.text(), url).not.toMatch(/Sigiloso/i);
  }
});
