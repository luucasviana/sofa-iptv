// Fotografa as telas geradas e grava as miniaturas em public/miniaturas (que ficam no repositório).
// Imagem do TMDB não entra no repositório: a foto sai com a capa genérica. Tela com capa ganha também
// uma foto vazada, com furos no lugar das capas, e a vitrine mostra as imagens do TMDB por trás dela.
// Rode depois de mudar algo em design/:  npm run miniaturas
// Usa o Edge ou o Chrome já instalado. Outro navegador: CANAL=chrome npm run miniaturas

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { chromium } from "@playwright/test";

const RAIZ = join(import.meta.dirname, "..");
const PUBLICO = join(RAIZ, "public");
const SAIDA = join(PUBLICO, "miniaturas");
const TIPOS = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
};
// Recorte do topo da tela e largura final da imagem.
const RECORTES = {
  tv: { recorte: [1920, 1080], largura: 640 },
  computador: { recorte: [1440, 900], largura: 640 },
  celular: { recorte: [390, 640], largura: 312 },
};

const CAPAS = ":is([data-capa],[data-cena],[data-fundo])";

const grupos = JSON.parse(await readFile(join(RAIZ, "src", "gerado", "telas.json"), "utf8"));
const fila = grupos
  .flatMap((g) => g.secoes.flatMap((s) => s.telas))
  .map((t) => ({ slug: t.slug, arquivo: `${t.slug}.webp`, ...RECORTES[t.aparelho] }));
fila.push({ slug: "inicio", arquivo: "capa.webp", recorte: [1920, 1080], largura: 1600 });
// Fotos maiores da página do site, sempre com a capa genérica.
for (const [slug, recorte] of [
  ["tv-ao-vivo", [1920, 1080]],
  ["filme", [1920, 1080]],
  ["series", [1920, 1080]],
  ["parceiro", [1440, 810]],
]) {
  fila.push({ slug, arquivo: `${slug}-grande.webp`, recorte, largura: 1280 });
}

const servidor = createServer(async (pedido, resposta) => {
  const caminho = join(PUBLICO, new URL(pedido.url, "http://x").pathname);
  try {
    const conteudo = await readFile(caminho);
    resposta.writeHead(200, { "content-type": TIPOS[extname(caminho)] }).end(conteudo);
  } catch {
    resposta.writeHead(404).end();
  }
}).listen(0);
const base = `http://localhost:${servidor.address().port}/quadros/`;

const navegador = await chromium.launch({ channel: process.env.CANAL ?? "msedge" });
await rm(SAIDA, { recursive: true, force: true });
await mkdir(SAIDA, { recursive: true });

/** Reduz a foto e converte para WebP dentro do próprio navegador. Com duas fotos, faz a vazada. */
const paraWebp = async ([largura, png, pngClaro]) => {
  const abrir = async (base64) => {
    const foto = new Image();
    foto.src = `data:image/png;base64,${base64}`;
    await foto.decode();
    const quadro = document.createElement("canvas");
    quadro.width = foto.width;
    quadro.height = foto.height;
    quadro.getContext("2d").drawImage(foto, 0, 0);
    return quadro;
  };
  const pontos = (quadro) =>
    quadro.getContext("2d").getImageData(0, 0, quadro.width, quadro.height);

  const foto = await abrir(png);
  if (pngClaro) {
    const escura = pontos(foto);
    const { data } = escura;
    const clara = pontos(await abrir(pngClaro)).data;
    // Capas pretas numa foto e brancas na outra: o quanto o ponto muda é o quanto a capa aparece nele.
    for (let i = 0; i < data.length; i += 4) {
      const cobre = 255 - Math.max(...[0, 1, 2].map((c) => clara[i + c] - data[i + c]));
      for (const c of [0, 1, 2]) data[i + c] = cobre ? (data[i + c] * 255) / cobre : 0;
      data[i + 3] = cobre;
    }
    foto.getContext("2d").putImageData(escura, 0, 0);
  }

  const quadro = document.createElement("canvas");
  quadro.width = largura;
  quadro.height = Math.round((foto.height * largura) / foto.width);
  const pincel = quadro.getContext("2d");
  pincel.imageSmoothingQuality = "high";
  pincel.drawImage(foto, 0, 0, quadro.width, quadro.height);
  return quadro.toDataURL("image/webp", 0.86).split(",")[1];
};

/** Onde está cada capa, em porcentagem do recorte. */
const acharCapas = (elementos, [largura, altura]) => {
  const parte = (valor, total) => Math.round((valor / total) * 10_000) / 100;
  return elementos
    .map((elemento) => {
      const caixa = elemento.getBoundingClientRect();
      const lugar = ["capa", "cena", "fundo"].find((nome) => nome in elemento.dataset);
      return {
        lugar,
        nome: elemento.dataset[lugar],
        x: parte(caixa.x, largura),
        y: parte(caixa.y, altura),
        l: parte(caixa.width, largura),
        a: parte(caixa.height, altura),
      };
    })
    .filter((capa) => capa.x < 100 && capa.y < 100);
};

const lugares = {};

async function trabalhar() {
  const pagina = await navegador.newPage();
  const estudio = await navegador.newPage();
  for (let item = fila.shift(); item; item = fila.shift()) {
    const [width, height] = item.recorte;
    await pagina.setViewportSize({ width, height });
    await pagina.goto(`${base}${item.slug}.html`);
    await pagina.evaluate(async (capas) => {
      for (const imagem of document.querySelectorAll(`${capas} > img`)) imagem.remove();
      await document.fonts.ready;
      // Para a abertura no instante em que a logo já está montada.
      for (const animacao of document.getAnimations()) {
        animacao.pause();
        animacao.currentTime = 6000;
      }
    }, CAPAS);
    const fotografar = async () => {
      const png = await pagina.screenshot({
        clip: { x: 0, y: 0, width, height },
        animations: "allow",
      });
      return png.toString("base64");
    };
    const gravar = async (arquivo, ...fotos) => {
      const webp = await estudio.evaluate(paraWebp, [item.largura, ...fotos]);
      await writeFile(join(SAIDA, arquivo), Buffer.from(webp, "base64"));
    };
    await gravar(item.arquivo, await fotografar());

    const capas = await pagina.$$eval(CAPAS, acharCapas, item.recorte);
    if (!capas.length || item.arquivo !== `${item.slug}.webp`) continue;
    const fotos = [];
    for (const cor of ["#000", "#fff"]) {
      await pagina.addStyleTag({
        content: `${CAPAS}{background:${cor}!important}${CAPAS}>svg{visibility:hidden}`,
      });
      fotos.push(await fotografar());
    }
    await gravar(`${item.slug}-vazada.webp`, ...fotos);
    lugares[item.slug] = capas;
  }
}
const total = fila.length;
await Promise.all([trabalhar(), trabalhar(), trabalhar(), trabalhar()]);
const emOrdem = Object.fromEntries(Object.entries(lugares).sort(([a], [b]) => (a < b ? -1 : 1)));
await writeFile(join(SAIDA, "capas.json"), `${JSON.stringify(emOrdem, null, 2)}\n`);

const cartao = await navegador.newPage({ viewport: { width: 1920, height: 1008 } });
await cartao.goto(`${base}inicio.html`);
await cartao.evaluate(async (capas) => {
  for (const imagem of document.querySelectorAll(`${capas} > img`)) imagem.remove();
  await document.fonts.ready;
}, CAPAS);
await writeFile(
  join(RAIZ, "src", "app", "opengraph-image.jpg"),
  await cartao.screenshot({ type: "jpeg", quality: 82 }),
);

await navegador.close();
servidor.close();
console.log(`${total} miniaturas em public/miniaturas`);
