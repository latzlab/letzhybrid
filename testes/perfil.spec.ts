import type { Page } from "@playwright/test";
import { codigo, expect, png, sql, test } from "./apoio";

const SENHA = "corrida-de-teste-8";
const futuro = (dias: number) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date(Date.now() + dias * 86_400_000));
const COMPLETO = () => ({
  nome: "Teste Automático da Silva", apelido: "Auto Silva", nascimento: "08/03/1994", categoria: "Masculino", email: "auto@exemplo.com", telefone: "(11) 98765-4321", instagram: "atleta.teste",
  cep: "01310-100", rua: "Avenida Paulista", numero: "1578", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP",
  altura: "178", peso: "78,5", camiseta: "M", camisetaCorte: "Masculino", short: "G", tenis: "42",
  bioCurta: "Treino às 6h, depois escola das crianças.", bio: "Comecei na corrida de rua em 2015.\n\nEm 2023 fiz o primeiro HYROX.", titulos: "Campeão da dupla, 2025", profissao: "Professor", hyroxDesde: "2023", treinosSemana: "9", localTreino: "Box Fictício", treinador: "Treinadora Fictícia",
  numeros: { hyrox_individual_pro: "1:05:30", hyrox_dupla: "58:12", skierg: "4:02", sled_push: "2:31", sled_pull: "3:40", burpee_broad_jump: "3:05", remo: "4:10", farmers_carry: "1:28", wall_balls: "4:55", corrida_5k: "18:40", corrida_10k: "39:05", agachamento: "142,5" },
  provas: [
    { evento: "HYROX Rio", modalidade: "HYROX", categoria: "Dupla Pro", data: "10/05/2025", cidade: "Rio de Janeiro", parceiro: "Pessoa Fictícia", tempo: "58:12", posicaoGeral: "3", posicaoIdade: "", link: "" },
    { evento: "HYROX São Paulo", modalidade: "HYROX", categoria: "Individual Pro", data: "12/09/2026", cidade: "São Paulo", parceiro: "", tempo: "1:05:30", posicaoGeral: "14", posicaoIdade: "2", link: "" },
  ],
  alvos: [{ evento: "HYROX Futuro", modalidade: "HYROX", categoria: "Individual Pro", data: futuro(47), cidade: "Fortaleza" }, { evento: "Prova Passada", data: "01/02/2020" }],
  strava: "strava.com/athletes/1", tiktok: "@atleta.teste", site: "javascript:alert(1)", parceiros: [{ marca: "Marca Fictícia", segmento: "Tênis", vigencia: "dezembro de 2027", exclusivo: "" }], autorizaDados: true, autorizaImagem: "sim",
});
const guardar = (id: string, dados: object, enviado = false) =>
  sql`update atletas set rascunho = ${JSON.stringify(dados)}::jsonb, situacao = ${enviado ? "enviado" : "preenchendo"},
    atualizado_em = now(), enviado_em = case when ${enviado} then now() end where id = ${id}`;
const semSobra = async (page: Page) =>
  expect(await page.evaluate(() => {
    const largura = document.documentElement.clientWidth;
    return [...document.querySelectorAll(".pf h1 span, .pf h2, .pf dd, .pf p, .pf li, .pf a")].filter((e) => e.getBoundingClientRect().right > largura + 1).map((e) => e.textContent!.slice(0, 40));
  })).toEqual([]);

test("perfil: mostra os dados, sem o código no endereço", async ({ page, atleta }) => {
  await guardar(atleta.id, COMPLETO(), true);
  await page.goto(atleta.link);
  await page.getByRole("link", { name: "Ver meu perfil" }).click();
  await expect(page).toHaveURL("/perfil");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Auto\s*Silva/);
  await expect(page.locator(".pf-tempos").getByText("1:05:30")).toBeVisible();
  await expect(page.getByText("Faltam 47 dias")).toBeVisible();
  await expect(page.locator(".pf-provas").first().locator("strong")).toHaveText(["HYROX São Paulo", "HYROX Rio"]); // mais nova primeiro
  await expect(page.locator(".pf-provas").last().locator("strong")).toHaveText(["HYROX Futuro", "Prova Passada"]);
  await expect(page.locator(".pf-estacoes li")).toHaveCount(8);
  await expect(page.locator(".pf-estacoes [data-vazia]")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "@atleta.teste" })).toHaveCount(2);
  expect(await page.locator('a[href^="javascript"]').count()).toBe(0);
  await expect(page.locator(".pf-falta")).toHaveCount(0);
  await semSobra(page);
});

test("perfil: editar leva à etapa e a mudança aparece na volta", async ({ page, atleta }) => {
  await guardar(atleta.id, { ...COMPLETO(), site: "", bio: "", provas: [], alvos: [] }, true);
  await sql`insert into arquivos (id, atleta_id, categoria, nome, tipo, tamanho, chave, situacao)
    values (gen_random_uuid(), ${atleta.id}, 'perfil', 'x.png', 'image/png', 70, ${`atletas/${atleta.id}/ficticio.png`}, 'pronto')`;
  await page.goto(`${atleta.link}/perfil`);
  await page.getByRole("link", { name: "Editar História" }).click();
  await expect(page.getByRole("heading", { name: "Etapa 4 de 8: História" })).toBeVisible();
  await page.getByLabel("Sua história").fill("Texto novo da história.");
  await expect(page.getByText("Salvo", { exact: true })).toBeVisible();
  await page.goto("/");
  await expect(page).toHaveURL("/perfil"); // quem está logado cai no perfil
  await expect(page.getByText("Texto novo da história.")).toBeVisible();
  await expect(page.getByText("Você mudou dados depois do envio.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Enviar de novo" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Adicionar provas" })).toBeVisible();
});

test("perfil: só para quem entrou, e fecha quando o acesso muda", async ({ page, atleta, browser }) => {
  await guardar(atleta.id, COMPLETO(), true);
  await page.goto("/perfil");
  await expect(page).toHaveURL("/");
  await page.goto(`${atleta.link}/perfil`);
  await expect(page).toHaveURL("/perfil");
  const outro = await browser.newContext();
  const visita = await outro.newPage();
  await visita.goto("/perfil");
  await expect(visita).toHaveURL("/");
  await outro.close();

  await sql`update atletas set pausado_em = now() where id = ${atleta.id}`;
  await page.goto("/perfil");
  await expect(page).toHaveURL("/");
  await sql`update atletas set pausado_em = null, link_versao = 2 where id = ${atleta.id}`;
  await page.goto("/perfil");
  await expect(page).toHaveURL("/");
  await page.goto(`/a/${codigo(atleta.id, 2)}/perfil`);
  await expect(page).toHaveURL("/perfil");
  await page.getByRole("link", { name: "Sair" }).click();
  await expect(page.getByLabel("Token")).toBeVisible();
  await page.goto("/perfil");
  await expect(page).toHaveURL("/");
});

test("perfil: login de quem já enviou abre o perfil", async ({ page, atleta }) => {
  await page.goto(atleta.link);
  await page.getByRole("button", { name: "Vamos" }).click();
  await page.getByRole("button", { name: "Pular apresentação" }).click();
  const email = `perfil-${atleta.id}@exemplo.com`;
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Crie uma senha").fill(SENHA);
  await page.getByRole("button", { name: "Criar senha e começar" }).click();
  await expect(page.getByRole("heading", { name: "Etapa 1 de 8: Você" })).toBeVisible({ timeout: 15_000 });
  await guardar(atleta.id, { ...COMPLETO(), email }, true);
  await page.goto("/");
  await page.getByRole("button", { name: "Já tenho cadastro" }).click();
  await page.getByLabel("E-mail ou WhatsApp").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/perfil", { timeout: 15_000 });
  await page.getByRole("link", { name: "Trocar senha" }).click();
  await expect(page.getByLabel("Senha nova")).toBeVisible();
});

test("perfil: quase vazio, com foto e nome comprido", async ({ page, atleta }) => {
  await guardar(atleta.id, { nome: "Maximilianusson Wolfeschlegelstein" });
  const headers = { "x-convite": atleta.convite };
  for (const categoria of ["perfil", ...Array(8).fill("foto")]) {
    const f = await (await page.request.post("/api/arquivos", { headers, data: { categoria, nome: "x.png", tamanho: 70 } })).json();
    await page.request.put(f.enviarPara, { headers: { "content-type": f.tipo }, data: png() });
    expect((await page.request.post(`/api/arquivos/${f.id}/concluir`, { headers })).ok()).toBeTruthy();
  }
  await page.goto(`${atleta.link}/perfil`);
  await expect(page.getByAltText("Foto de Maximilianusson")).toBeVisible();
  await expect(page.getByText("Seu cadastro ainda não foi enviado.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Continuar na etapa 1" })).toBeVisible();
  await expect(page.locator(".pf-galeria li")).toHaveCount(6);
  await page.getByRole("button", { name: "Mostrar mais 2 de 2" }).click();
  await expect(page.locator(".pf-galeria li")).toHaveCount(8);
  await semSobra(page);
});
