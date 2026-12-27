// Abre todas as telas geradas e o visualizador de cada uma: sem erro no console e sem link quebrado.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Grupo } from "../src/lib/telas";
import { simularTmdb } from "./tmdb";

const grupos: Grupo[] = JSON.parse(readFileSync("src/gerado/telas.json", "utf8"));
const telas = grupos.flatMap((grupo) => grupo.secoes.flatMap((secao) => secao.telas));
const LOTE = 12;

test.skip(({ isMobile }) => Boolean(isMobile), "o conteúdo das telas não depende da janela");

test("são 84 telas, cada uma com slug próprio", () => {
  expect(new Set(telas.map((tela) => tela.slug)).size).toBe(84);
});

for (let i = 0; i < telas.length; i += LOTE) {
  test(`telas ${i + 1} a ${Math.min(i + LOTE, telas.length)}`, async ({ page, baseURL }) => {
    test.setTimeout(60_000);
    await simularTmdb(page);
    const problemas: string[] = [];
    let atual = "";
    page.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning") problemas.push(`${atual}: ${m.text()}`);
    });
    page.on("pageerror", (erro) => problemas.push(`${atual}: ${erro.message}`));
    page.on("response", (r) => {
      if (r.status() >= 400) problemas.push(`${atual}: ${r.status()} ${r.url()}`);
    });
    page.on("request", (r) => {
      // Fora do próprio site, só as capas do TMDB.
      const daqui = [`${baseURL}/`, "https://image.tmdb.org/t/p/", "data:"];
      if (!daqui.some((inicio) => r.url().startsWith(inicio))) {
        problemas.push(`${atual}: pediu ${r.url()}`);
      }
    });

    for (const tela of telas.slice(i, i + LOTE)) {
      atual = tela.slug;
      await page.goto(`/telas/${tela.slug}`);
      await expect(page.getByRole("heading", { level: 1, name: tela.titulo })).toBeVisible();
      const quadro = page.frameLocator("iframe").locator("body > div");
      await expect(quadro).toBeVisible();

      const { hrefs, largura, altura } = await quadro.evaluate(async (raiz) => {
        await document.fonts.ready;
        return {
          hrefs: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href") ?? ""),
          largura: document.documentElement.scrollWidth,
          altura: raiz.getBoundingClientRect().height,
        };
      });
      expect(largura, `${atual} vaza para o lado`).toBe(tela.largura);
      expect(altura, `${atual} mais alta que o quadro`).toBeLessThan(tela.altura + 1);
      for (const href of hrefs) {
        const existe = telas.some((t) => href === `/telas/${t.slug}`);
        expect(existe, `${atual}: link ${href}`).toBe(true);
      }
    }
    expect(problemas).toEqual([]);
  });
}
