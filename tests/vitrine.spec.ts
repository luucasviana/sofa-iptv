import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { derrubarTmdb, simularTmdb } from "./tmdb";

const temCapas = readFileSync("src/gerado/telas.json", "utf8").includes("image.tmdb.org");

async function semRolagemLateral(page: Page) {
  const sobra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(sobra).toBeLessThanOrEqual(0);
}

const quadro = (page: Page) => page.frameLocator("iframe");
const titulo = (page: Page) => page.getByRole("heading", { level: 1 });

test.beforeEach(({ page }) => simularTmdb(page));

test("abre a vitrine, entra numa tela de TV e avança", async ({ page }) => {
  await page.goto("/");
  await expect(titulo(page)).toHaveText("A sua lista de IPTV numa TV fácil de usar");
  await expect(page.getByText("a parte web já funciona em demonstração")).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(1);
  await semRolagemLateral(page);

  await page.locator("#app").getByRole("link", { name: "TV ao vivo", exact: true }).click();
  await expect(page).toHaveURL("/telas/tv-ao-vivo");
  await expect(quadro(page).getByText("Sítio Zuca 12 [Câmera Principal]").first()).toBeVisible();
  await semRolagemLateral(page);

  await page.getByRole("link", { name: "Tela próxima: Filmes" }).click();
  await expect(titulo(page)).toHaveText("Filmes");
  await page.keyboard.press("ArrowRight");
  await expect(titulo(page)).toHaveText("Séries");
  await page.keyboard.press("ArrowLeft");
  await expect(titulo(page)).toHaveText("Filmes");
});

test("amplia uma tela de TV sem rolar a página para o lado", async ({ page }) => {
  await page.goto("/telas/inicio");
  const tela = page.locator("iframe");
  await expect(tela).toBeVisible();
  const antes = (await tela.boundingBox())?.width ?? 0;
  await page.getByRole("button", { name: "Ampliar" }).click();
  await expect.poll(async () => (await tela.boundingBox())?.width ?? 0).toBeGreaterThan(antes);
  await semRolagemLateral(page);
});

test("troca computador e celular num painel e segue um link da tela", async ({ page }) => {
  await page.goto("/telas/painel-inicio");
  const versoes = page.getByRole("navigation", { name: "Versão da tela" });
  await versoes.getByRole("link", { name: "Celular" }).click();
  await expect(page).toHaveURL("/telas/painel-inicio-cel");
  await expect(titulo(page)).toHaveText("Dono no celular: visão geral");
  await semRolagemLateral(page);

  await quadro(page).locator('a[href="/telas/painel-pedidos-cel"]').first().click();
  await expect(page).toHaveURL("/telas/painel-pedidos-cel");
  await versoes.getByRole("link", { name: "Computador" }).click();
  await expect(page).toHaveURL("/telas/painel-pedidos");
  await semRolagemLateral(page);
});

test("usa telas interativas", async ({ page }) => {
  await page.goto("/telas/config-idioma");
  const ingles = quadro(page).getByRole("radio", { name: /English/ });
  await expect(ingles).toHaveAttribute("aria-checked", "false");
  await expect(ingles).toHaveAttribute("data-acao");
  await ingles.click();
  await expect(ingles).toHaveAttribute("aria-checked", "true");

  // Seta apertada com o foco dentro da tela também troca de tela.
  await page.keyboard.press("ArrowRight");
  await expect(page).not.toHaveURL("/telas/config-idioma");

  await page.goto("/telas/senha-adulto");
  await expect(quadro(page).getByText("Digite a senha")).toBeVisible();
  await page.getByLabel("Situação desta tela").selectOption("Criar senha");
  await expect(quadro(page).getByText("Crie uma senha de 4 números")).toBeVisible();
});

test("a TV da capa navega entre telas", async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), "no celular a TV da capa é pequena: o caminho é o visualizador");
  await page.goto("/");
  await quadro(page).locator('a[href="/telas/filmes"]').first().click();
  await expect(page.getByRole("button", { name: "Voltar ao início" })).toBeVisible();
  await expect(quadro(page).getByText("Todos os filmes")).toBeVisible();
  await expect(page).toHaveURL("/");
});

test("com a chave do TMDB, a capa cobre o desenho genérico", async ({ page }) => {
  test.skip(!temCapas, "telas geradas sem a chave do TMDB");
  await page.goto("/telas/filmes");
  const lugar = quadro(page).locator('[data-capa="Cidade de Deus"]');
  const capa = lugar.getByAltText("Cidade de Deus");
  // A medida só vale depois que o estilo da tela carrega.
  await expect(async () => {
    expect(await capa.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect(await capa.boundingBox()).toEqual(await lugar.boundingBox());
  }).toPass();

  await page.goto("/");
  const miniatura = page.locator('#app a[href="/telas/filmes"]');
  await expect(miniatura.locator('img[src^="https://image.tmdb.org/"]')).toHaveCount(10);
});

test("sem a chave ou com o TMDB fora do ar, fica o desenho genérico", async ({ page }) => {
  await derrubarTmdb(page);
  await page.goto("/telas/filmes");
  const lugar = quadro(page).locator('[data-capa="Cidade de Deus"]');
  await expect(lugar.locator("svg")).toBeVisible();
  await expect(lugar.locator("img")).toHaveCount(0);
});

test("o aviso de demonstração leva ao crédito do TMDB", async ({ page }) => {
  await page.goto("/telas/filmes");
  await expect(page.getByText("Dados de demonstração.")).toBeVisible();
  await page.getByRole("link", { name: "Créditos" }).click();
  await expect(page).toHaveURL("/#creditos");
  const creditos = page.getByRole("region", { name: "Créditos" });
  await expect(creditos).toBeInViewport();
  await expect(creditos).toContainText(
    "This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.",
  );
  await expect(creditos.getByRole("link", { name: /TMDB/ })).toHaveAttribute(
    "href",
    "https://www.themoviedb.org",
  );
  await semRolagemLateral(page);
});

test("páginas de apoio não rolam para o lado", async ({ page }) => {
  await page.goto("/componentes");
  await page.getByRole("button", { name: "Abrir janela" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await semRolagemLateral(page);
  const resposta = await page.goto("/telas/nao-existe");
  expect(resposta?.status()).toBe(404);
  await expect(page.getByText("Esta página não existe")).toBeVisible();
});
