import type { Page } from "@playwright/test";

const TMDB = "https://image.tmdb.org/**";
const PONTO = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
  "base64",
);

/** Troca as imagens do TMDB por uma de teste, para nenhum teste depender da internet. */
export const simularTmdb = (page: Page) =>
  page.route(TMDB, (pedido) => pedido.fulfill({ contentType: "image/png", body: PONTO }));

export const derrubarTmdb = (page: Page) => page.route(TMDB, (pedido) => pedido.abort());
