// Respostas simuladas: nenhum teste chama o TMDB de verdade.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buscarImagens } from "./tmdb.js";

const TITULOS = {
  "Cidade de Deus": { tipo: "filme", ano: 2002, id: 598 },
  "Família Soprano": { tipo: "serie", ano: 1999, id: 1398, temporada: 1 },
};

/** Troca o fetch por uma resposta pronta e guarda os avisos do console. */
function simular(t, responder) {
  const avisos = t.mock.method(console, "warn", () => {});
  const pedidos = t.mock.method(globalThis, "fetch", async (url, opcoes) =>
    responder(new URL(url), opcoes),
  );
  return { avisos: () => avisos.mock.calls.map((c) => c.arguments[0]), pedidos: pedidos.mock };
}

test("monta capa, cena e episódios com as respostas do TMDB", async (t) => {
  const { avisos, pedidos } = simular(t, (url, { headers }) => {
    assert.equal(headers.Authorization, "Bearer segredo");
    assert.equal(url.searchParams.get("language"), "pt-BR");
    if (url.pathname === "/3/movie/598") {
      return Response.json({
        release_date: "2002-08-30",
        poster_path: "/capa.jpg",
        backdrop_path: "/cena.jpg",
      });
    }
    assert.equal(url.pathname, "/3/tv/1398");
    assert.equal(url.searchParams.get("append_to_response"), "season/1");
    return Response.json({
      first_air_date: "1999-01-10",
      poster_path: "/serie.jpg",
      backdrop_path: null,
      "season/1": { episodes: [{ episode_number: 3, still_path: "/ep3.jpg" }] },
    });
  });
  assert.deepEqual(await buscarImagens(TITULOS, "segredo"), {
    "Cidade de Deus": { capa: "/capa.jpg", cena: "/cena.jpg" },
    "Família Soprano": { capa: "/serie.jpg", cena: null },
    "Família Soprano T1:E3": { cena: "/ep3.jpg" },
  });
  assert.equal(pedidos.callCount(), 2);
  assert.deepEqual(avisos(), []);
});

test("sem a chave não chama o TMDB", async (t) => {
  const { pedidos } = simular(t, () => assert.fail("não devia chamar"));
  assert.deepEqual(await buscarImagens(TITULOS, undefined), {});
  assert.deepEqual(await buscarImagens(TITULOS, ""), {});
  assert.equal(pedidos.callCount(), 0);
});

test("chave recusada ou TMDB fora do ar: avisa e segue sem capas", async (t) => {
  const { avisos } = simular(t, (url) => {
    if (url.pathname.includes("/tv/")) throw new TypeError("fetch failed");
    return new Response("{}", { status: 401 });
  });
  assert.deepEqual(await buscarImagens(TITULOS, "segredo"), {});
  assert.deepEqual(avisos(), [
    "Capa genérica em Cidade de Deus: o TMDB respondeu 401",
    "Capa genérica em Família Soprano: fetch failed",
  ]);
});

test("id de um homônimo de outro ano fica de fora", async (t) => {
  const { avisos } = simular(t, () =>
    Response.json({ release_date: "1994-12-22", poster_path: "/a.jpg", backdrop_path: "/b.jpg" }),
  );
  const titulos = { "Street Fighter": { tipo: "filme", ano: 2026, id: 11667 } };
  assert.deepEqual(await buscarImagens(titulos, "segredo"), {});
  assert.match(avisos()[0], /Street Fighter: o ano não confere/);
});

test("endereço fora do padrão não chega ao HTML", async (t) => {
  simular(t, () =>
    Response.json({
      release_date: "2002-08-30",
      poster_path: '/x.jpg" onload="alert(1)',
      backdrop_path: "/ok.jpg",
    }),
  );
  const titulos = { "Cidade de Deus": TITULOS["Cidade de Deus"] };
  assert.deepEqual(await buscarImagens(titulos, "segredo"), {
    "Cidade de Deus": { capa: null, cena: "/ok.jpg" },
  });
});
