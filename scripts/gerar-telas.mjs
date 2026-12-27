// Gera as páginas estáticas das telas a partir de design/.
//   design/*.dc.html + design/canvas.json  ->  public/quadros/*.html  e  src/gerado/telas.json
// Com API_LEITURA_TMDB, as capas de design/titulos.json vêm do TMDB. Sem ela, ficam as genéricas.
// uso: npm run telas   (roda sozinho antes do dev e do build)
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { desenhar, enderecoDa, Logica, LUGAR, lerMolde, ligar, slugDe } from "./telas/motor.js";
import { buscarImagens } from "./telas/tmdb.js";

const RAIZ = join(import.meta.dirname, "..");
const DESIGN = process.env.DESIGN ?? join(RAIZ, "design");
const SAIDA = process.env.SAIDA ?? join(RAIZ, "public", "quadros");
const GERADO = process.env.GERADO ?? join(RAIZ, "src", "gerado");

// Só os pesos que o desenho usa.
const FONTES = [
  ["IBM Plex Sans", "ibm-plex-sans", [400, 500, 600, 700]],
  ["IBM Plex Mono", "ibm-plex-mono", [400, 500, 600]],
  ["Gasoek One", "gasoek-one", [400]],
];

const GRUPOS = [
  {
    id: "app",
    nome: "App de TV",
    resumo: "O que aparece na TV e as páginas de celular que ela abre.",
  },
  {
    id: "site",
    nome: "Site",
    resumo: "A página de apresentação e a chegada pelo link de um parceiro.",
  },
  {
    id: "dono",
    nome: "Painel do dono",
    resumo: "Pedidos, aparelhos, parceiros, saques e ajustes.",
  },
  {
    id: "parceiro",
    nome: "Painel do parceiro",
    resumo: "Cupom, vendas e pedido de saque do bônus.",
  },
  {
    id: "guia",
    nome: "Guia de design",
    resumo: "Cores, letras, formas e componentes do SofáIPTV.",
  },
];
const GRUPO_DA_SECAO = {
  "titulo-guia": "guia",
  "titulo-site": "site",
  "titulo-entrada": "dono",
  "titulo-painel-dono": "dono",
  "titulo-painel-parceiro": "parceiro",
};
// Esta tela está desenhada junto da entrada dos painéis, mas é o primeiro acesso do parceiro.
const SECAO_DO_QUADRO = { ParceiroConvite: "titulo-painel-parceiro" };

const ROTULOS = { estado: "Situação", tipo: "Tipo", plano: "Plano" };

// Na miniatura a tela tem uns 300 px de largura: imagem menor basta.
const TAMANHOS_DA_MINIATURA = { capa: "w92", cena: "w300", fundo: "w780" };

function lerQuadro(nome, fonte) {
  const roteiro = fonte.match(
    /<script type="text\/x-dc" data-dc-script data-props='([^']*)'>([\s\S]*?)<\/script>/,
  );
  const cabeca = fonte.match(/<helmet>([\s\S]*?)<\/helmet>/);
  const fim = fonte.indexOf("</x-dc>");
  if (!roteiro || !cabeca || fim < 0) throw new Error(`${nome}: formato de quadro não reconhecido`);

  const { $preview, ...definicoes } = JSON.parse(roteiro[1]);
  return {
    nome,
    slug: slugDe(nome),
    estilo: cabeca[1].match(/<style>([\s\S]*?)<\/style>/)[1].trim(),
    molde: fonte.slice(fonte.indexOf("</helmet>") + "</helmet>".length, fim).trim(),
    codigo: roteiro[2].trim(),
    props: Object.fromEntries(Object.entries(definicoes).map(([k, d]) => [k, d.default])),
    variacoes: Object.entries(definicoes)
      .filter(([, d]) => d.editor === "enum")
      .map(([id, d]) => ({ id, nome: ROTULOS[id] ?? id, padrao: d.default, opcoes: d.options })),
  };
}

function desenharQuadro(quadro, titulos, imagens) {
  // O código vem de design/, que faz parte deste repositório.
  const Componente = new Function("DCLogic", `${quadro.codigo}\nreturn Component;`)(Logica);
  const tela = new Componente(quadro.props);
  tela.props = quadro.props;
  // data-acao só aparece quando o motor sobe no navegador: antes disso, clicar não faz nada.
  const html = ligar(desenhar(lerMolde(quadro.molde), tela.renderVals()), imagens).replace(
    / data-acao="\d+"/g,
    "",
  );
  const sobra = html.match(/\{\{[^}]*\}\}|<\/?sc-|href="[^"]*\.dc\.html/);
  if (sobra) throw new Error(`${quadro.nome}: sobrou "${sobra[0]}" depois de desenhar`);
  for (const [, , nome] of html.matchAll(LUGAR)) {
    const titulo = nome.replace(/ T\d+:E\d+$/, "");
    if (!titulos[titulo]) throw new Error(`${quadro.nome}: "${titulo}" não está em titulos.json`);
  }
  return html;
}

function pagina(quadro, ficha, corpo) {
  // "<" escapado: o molde vai dentro de um <script> e não pode fechar a tag.
  const dados = JSON.stringify({
    molde: quadro.molde,
    props: quadro.props,
    imagens: quadro.imagens,
  }).replaceAll("<", "\\u003c");
  const viva = quadro.vivo
    ? `<script type="module">
import { Logica as DCLogic, montar } from "./motor.js";
${quadro.codigo}
montar(Component, ${dados});
</script>
`
    : "";
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${ficha.w}">
<meta name="robots" content="noindex">
<title>${ficha.title} · SofáIPTV</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="./quadro.css">
<style>
${quadro.estilo}
</style>
</head>
<body>${corpo}</body>
<script type="module" src="./quadro.js"></script>
${viva}</html>
`;
}

async function copiarFontes() {
  await mkdir(join(SAIDA, "fontes"), { recursive: true });
  const faces = [];
  for (const [familia, pacote, pesos] of FONTES) {
    for (const peso of pesos) {
      const arquivo = `${pacote}-latin-${peso}-normal.woff2`;
      await cp(
        join(RAIZ, "node_modules", "@fontsource", pacote, "files", arquivo),
        join(SAIDA, "fontes", arquivo),
      );
      faces.push(
        `@font-face{font-family:"${familia}";font-style:normal;font-weight:${peso};font-display:swap;src:url("/quadros/fontes/${arquivo}") format("woff2")}`,
      );
    }
  }
  return faces.join("\n");
}

const CSS_DO_QUADRO = `
html{background:#1E1F23}
.solta body>div{margin-inline:auto}
[data-inerte]{cursor:default}
:is([data-capa],[data-cena],[data-fundo]){display:grid!important;grid-template:100%/100%;place-items:center}
:is([data-capa],[data-cena],[data-fundo])>:is(svg,img){grid-area:1/1}
:is([data-capa],[data-cena],[data-fundo])>img{order:1;width:100%;height:100%;object-fit:cover;border-radius:inherit}
.mostrar-clicaveis :is(a[href],[data-acao]){outline:3px solid #F7A501!important;outline-offset:3px!important}
`;

/** "Assinatura: teste grátis" e "Logo (aqui repete)" viram título e descrição. */
function dividirNota(texto) {
  const [, titulo, resto = ""] = texto.match(/^([^:(]+?)\s*(?:[:(]\s*(.*?)\)?)?$/);
  // O parêntese do fim só sai quando abriu junto com a descrição.
  const descricao = resto.includes("(") && !resto.includes(")") ? `${resto})` : resto;
  return { titulo, descricao: descricao && descricao[0].toUpperCase() + descricao.slice(1) };
}

function secaoDe(nome, ficha, notas) {
  if (SECAO_DO_QUADRO[nome]) return SECAO_DO_QUADRO[nome];
  const acima = Object.entries(notas)
    .filter(([, n]) => n.y <= ficha.y && ficha.x >= n.x && ficha.x < n.x + n.maxW)
    .sort(([, a], [, b]) => b.y - a.y);
  if (!acima.length) throw new Error(`${nome}: nenhuma nota de seção acima do quadro`);
  return acima[0][0];
}

const canvas = JSON.parse(await readFile(join(DESIGN, "canvas.json"), "utf8"));
const arquivos = (await readdir(DESIGN)).filter((n) => n.endsWith(".dc.html"));
const fora = arquivos.filter((n) => !canvas.boards[n]);
if (fora.length) throw new Error(`Sem ficha no canvas.json: ${fora.join(", ")}`);

await rm(SAIDA, { recursive: true, force: true });
await mkdir(SAIDA, { recursive: true });
await mkdir(GERADO, { recursive: true });

const titulos = JSON.parse(await readFile(join(DESIGN, "titulos.json"), "utf8"));
const imagens = await buscarImagens(titulos, process.env.API_LEITURA_TMDB);
// Onde ficam as capas em cada miniatura. O arquivo sai de scripts/gerar-miniaturas.mjs.
const lugares = JSON.parse(
  await readFile(join(RAIZ, "public", "miniaturas", "capas.json"), "utf8"),
);

const capasDaMiniatura = (slug) =>
  (lugares[slug] ?? []).flatMap(({ lugar, nome, ...caixa }) => {
    const src = enderecoDa(imagens, lugar, nome, TAMANHOS_DA_MINIATURA[lugar]);
    return src ? [{ src, ...caixa }] : [];
  });

const nomes = canvas.order.map((n) => n.replace(".dc.html", ""));
const secoes = new Map();

for (const nome of nomes) {
  const ficha = canvas.boards[`${nome}.dc.html`];
  const quadro = lerQuadro(nome, await readFile(join(DESIGN, `${nome}.dc.html`), "utf8"));
  const interativa = /onClick="\{\{/.test(quadro.molde);
  quadro.vivo = interativa || quadro.variacoes.length > 0;
  quadro.imagens = /\sdata-(capa|cena|fundo)=/.test(quadro.molde) ? imagens : undefined;
  const corpo = desenharQuadro(quadro, titulos, imagens);
  await writeFile(join(SAIDA, `${quadro.slug}.html`), pagina(quadro, ficha, corpo));

  const par = nome.endsWith("Cel") ? nome.slice(0, -3) : `${nome}Cel`;
  const secao = secaoDe(nome, ficha, canvas.notes);
  if (!secoes.has(secao)) secoes.set(secao, []);
  secoes.get(secao).push({
    slug: quadro.slug,
    titulo: ficha.title,
    largura: ficha.w,
    altura: ficha.h,
    aparelho: ficha.w === 1920 ? "tv" : ficha.w === 390 ? "celular" : "computador",
    par: nomes.includes(par) ? slugDe(par) : null,
    interativa,
    variacoes: quadro.variacoes,
    capas: capasDaMiniatura(quadro.slug),
  });
}

const grupos = GRUPOS.map((grupo) => ({
  ...grupo,
  secoes: Object.entries(canvas.notes)
    .filter(([id]) => (GRUPO_DA_SECAO[id] ?? "app") === grupo.id && secoes.has(id))
    .sort(([, a], [, b]) => a.y - b.y || a.x - b.x)
    .map(([id, nota]) => ({
      id: id.replace("titulo-", ""),
      ...dividirNota(nota.text),
      telas: secoes.get(id),
    })),
}));

for (const arquivo of ["cores.js", "motor.js", "quadro.js"]) {
  await cp(join(import.meta.dirname, "telas", arquivo), join(SAIDA, arquivo));
}
await writeFile(join(SAIDA, "quadro.css"), (await copiarFontes()) + CSS_DO_QUADRO);
await writeFile(join(GERADO, "telas.json"), `${JSON.stringify(grupos, null, 2)}\n`);
const comCapa = Object.keys(titulos).filter((titulo) => imagens[titulo]).length;
console.log(
  `${nomes.length} telas geradas em public/quadros, ${comCapa ? `com ${comCapa} de ${Object.keys(titulos).length} títulos do TMDB` : "com as capas genéricas"}`,
);
