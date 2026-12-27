import assert from "node:assert/strict";
import { test } from "node:test";
import { calcularCores } from "./cores.js";
import { desenhar, lerMolde, ligar, slugDe } from "./motor.js";

const usar = (molde, escopo, acoes) => desenhar(lerMolde(molde), escopo, acoes);

test("repete listas aninhadas e respeita condições", () => {
  const molde =
    '<sc-for list="{{grupos}}" as="g"><b>{{g.nome}}</b><sc-for list="{{g.itens}}" as="i"><sc-if value="{{i.ativo}}">{{i.nome}},</sc-if></sc-for></sc-for>';
  const grupos = [
    { nome: "A", itens: [{ nome: "um", ativo: true }, { nome: "dois" }] },
    { nome: "B", itens: [{ nome: "três", ativo: true }] },
  ];
  assert.equal(usar(molde, { grupos }), "<b>A</b>um,<b>B</b>três,");
});

test("valor ausente some e texto especial é escapado", () => {
  const html = usar('<i title="{{a}}">{{b.c}}</i>', { a: 'x" <y>' });
  assert.equal(html, '<i title="x&quot; &lt;y&gt;"></i>');
});

test("clique vira data-acao na ordem das funções", () => {
  const acoes = [];
  const itens = [{ f: () => "primeira" }, { f: () => "segunda" }];
  const html = usar(
    '<sc-for list="{{itens}}" as="i"><button onClick="{{ i.f }}"></button></sc-for><button onClick=""></button>',
    { itens },
    acoes,
  );
  assert.equal(
    html,
    '<button data-acao="0"></button><button data-acao="1"></button><button></button>',
  );
  assert.deepEqual(
    acoes.map((f) => f()),
    ["primeira", "segunda"],
  );
});

test("mistura de cor sai calculada, igual ao Chromium", () => {
  const estilo = calcularCores(
    "a color-mix(in oklch, #F7A501 68%, #1E1F23) b color-mix(in oklch, #36C46F 18%, #232429)",
  );
  assert.equal(estilo, "a #ac7724 b #2a3f2f");
});

test("marca sem fechamento é erro", () => {
  assert.throws(() => lerMolde('<sc-if value="{{a}}">x'), /sem fechamento/);
});

test("link entre quadros vai para a vitrine e link vazio não navega", () => {
  assert.equal(slugDe("PainelInicioCel"), "painel-inicio-cel");
  assert.equal(slugDe("Main"), "inicio");
  assert.match(ligar('<a href="Main.dc.html">'), /href="\/telas\/inicio" target="_top"/);
  assert.doesNotMatch(ligar('<a href="#">'), /href/);
});

test("lugar marcado recebe a imagem do título e, sem ela, fica com o desenho genérico", () => {
  const imagens = {
    "Cidade de Deus": { capa: "/capa.jpg", cena: "/cena.jpg" },
    Dark: { capa: null, cena: null },
  };
  const lugar = (tipo, nome) => `<span data-${tipo}="${nome}" style="color: red"><svg></svg>`;
  assert.equal(
    ligar(lugar("capa", "Cidade de Deus"), imagens),
    '<span data-capa="Cidade de Deus" style="color: red"><img src="https://image.tmdb.org/t/p/w342/capa.jpg" alt="Cidade de Deus" loading="lazy" decoding="async" onerror="this.remove()"><svg></svg>',
  );
  assert.match(ligar(lugar("cena", "Cidade de Deus"), imagens), /w780\/cena\.jpg/);
  assert.match(ligar(lugar("fundo", "Cidade de Deus"), imagens), /w1280\/cena\.jpg/);
  for (const nome of ["Dark", "Bacurau"]) {
    assert.equal(ligar(lugar("capa", nome), imagens), lugar("capa", nome));
  }
  assert.equal(ligar(lugar("capa", "Cidade de Deus")), lugar("capa", "Cidade de Deus"));
});
