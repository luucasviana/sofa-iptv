// Motor das telas: lê o molde de um quadro e devolve HTML pronto.
// O mesmo arquivo roda no gerador (Node) e no navegador, então a tela gerada e a tela viva saem iguais.
//
// O molde é HTML comum com três recursos:
//   {{caminho}}                         valor vindo do renderVals()
//   <sc-for list="{{lista}}" as="x">    repete o miolo para cada item
//   <sc-if value="{{condicao}}">        mostra o miolo só quando a condição vale
//   onClick="{{funcao}}"                chama a função no clique
// e uma marca de imagem: data-capa, data-cena ou data-fundo com o nome de um título de titulos.json.

import { calcularCores } from "./cores.js";

const MARCA = /<(\/?)sc-(for|if)\b([^>]*)>/g;
const FURO = /\{\{\s*([^}]+?)\s*\}\}/g;
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
/** Lugar de imagem no HTML: capa em pé, cena deitada num cartão ou cena de fundo. */
export const LUGAR = /<\w+[^>]*\sdata-(capa|cena|fundo)="([^"]+)"[^>]*>/g;
const TAMANHOS = { capa: "w342", cena: "w780", fundo: "w1280" };

const escapar = (texto) => String(texto).replace(/[&<>"]/g, (c) => ESCAPES[c]);

const caminhoDe = (atributos, nome) => {
  const achado = new RegExp(`${nome}="\\{\\{\\s*([^}]+?)\\s*\\}\\}"`).exec(atributos);
  if (!achado) throw new Error(`Falta ${nome}="{{...}}" em <sc-... ${atributos}>`);
  return achado[1];
};

/** Transforma o texto do molde numa árvore de textos, repetições e condições. */
export function lerMolde(molde) {
  const raiz = { tipo: "raiz", filhos: [] };
  const pilha = [raiz];
  // Clique vira data-acao com um furo especial ("@"), resolvido na hora de desenhar.
  const fonte = molde
    .replace(/\sonClick=""/g, "")
    .replace(/onClick="\{\{\s*([^}]+?)\s*\}\}"/g, 'data-acao="{{@$1}}"');
  let inicio = 0;
  const texto = (fim) => {
    if (fim > inicio) pilha.at(-1).filhos.push({ tipo: "texto", texto: fonte.slice(inicio, fim) });
  };

  for (const marca of fonte.matchAll(MARCA)) {
    const [inteira, fecha, tipo, atributos] = marca;
    texto(marca.index);
    inicio = marca.index + inteira.length;
    if (fecha) {
      const aberta = pilha.pop();
      if (aberta.tipo !== tipo) throw new Error(`</sc-${tipo}> fora de lugar`);
      continue;
    }
    const no =
      tipo === "for"
        ? {
            tipo,
            lista: caminhoDe(atributos, "list"),
            nome: /\bas="(\w+)"/.exec(atributos)[1],
            filhos: [],
          }
        : { tipo, valor: caminhoDe(atributos, "value"), filhos: [] };
    pilha.at(-1).filhos.push(no);
    pilha.push(no);
  }
  texto(fonte.length);
  if (pilha.length > 1) throw new Error(`<sc-${pilha.at(-1).tipo}> sem fechamento`);
  return raiz;
}

function buscar(caminho, escopo) {
  if (caminho === "true") return true;
  if (caminho === "false") return false;
  return caminho.split(".").reduce((alvo, chave) => alvo?.[chave], escopo);
}

/** Desenha a árvore com os valores do escopo. As funções de clique entram em `acoes`, na ordem. */
export function desenhar(no, escopo, acoes = []) {
  if (no.tipo === "texto") {
    return no.texto.replace(FURO, (_, caminho) => {
      if (caminho.startsWith("@")) return acoes.push(buscar(caminho.slice(1), escopo)) - 1;
      const valor = buscar(caminho, escopo);
      return valor == null || typeof valor === "function" ? "" : escapar(valor);
    });
  }
  const miolo = (local) => no.filhos.map((filho) => desenhar(filho, local, acoes)).join("");
  if (no.tipo === "for") {
    return (buscar(no.lista, escopo) ?? [])
      .map((item) => miolo({ ...escopo, [no.nome]: item }))
      .join("");
  }
  if (no.tipo === "if") return buscar(no.valor, escopo) ? miolo(escopo) : "";
  return miolo(escopo);
}

/** "PainelInicioCel" vira "painel-inicio-cel". "Main" é a tela de início do app. */
export function slugDe(quadro) {
  if (quadro === "Main") return "inicio";
  return quadro.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

/** Endereço da imagem de um título no TMDB. Nada, quando o título veio sem ela. */
export function enderecoDa(imagens, lugar, nome, tamanho = TAMANHOS[lugar]) {
  const arquivo = imagens[nome]?.[lugar === "capa" ? "capa" : "cena"];
  return arquivo && `https://image.tmdb.org/t/p/${tamanho}${arquivo}`;
}

/** Imagem do TMDB por cima do desenho genérico, que continua embaixo se ela faltar ou falhar. */
function ilustrar(html, imagens) {
  return html.replace(LUGAR, (abertura, lugar, nome) => {
    const src = enderecoDa(imagens, lugar, nome);
    if (!src) return abertura;
    return `${abertura}<img src="${src}" alt="${nome}" loading="lazy" decoding="async" onerror="this.remove()">`;
  });
}

/** Link entre quadros aponta para a vitrine. Link sem destino vira texto que não navega. */
export function ligar(html, imagens = {}) {
  return ilustrar(calcularCores(html), imagens)
    .replace(
      /href="([A-Za-z]+)\.dc\.html"/g,
      (_, quadro) => `href="/telas/${slugDe(quadro)}" target="_top"`,
    )
    .replace(/href="#?"/g, 'role="link" aria-disabled="true" data-inerte');
}

/** Base das telas com estado: guarda props e state, e avisa quando o state muda. */
export class Logica {
  constructor(props = {}) {
    this.props = props;
    this.state = {};
  }

  setState(parte) {
    this.state = { ...this.state, ...parte };
    this.aoMudar?.();
  }
}

/** Leva o DOM atual até o novo mexendo só no que mudou: foco, digitação e transições continuam. */
function igualar(atual, novo) {
  for (const { name, value } of novo.attributes) {
    if (atual.getAttribute(name) !== value) atual.setAttribute(name, value);
  }
  for (const { name } of [...atual.attributes]) {
    if (!novo.hasAttribute(name)) atual.removeAttribute(name);
  }
  igualarFilhos(atual, novo);
}

function igualarFilhos(atual, novo) {
  const velhos = [...atual.childNodes];
  const novos = [...novo.childNodes];
  novos.forEach((filho, i) => {
    const velho = velhos[i];
    if (!velho) atual.append(filho);
    else if (velho.nodeName !== filho.nodeName) velho.replaceWith(filho);
    else if (velho.nodeType === Node.ELEMENT_NODE) igualar(velho, filho);
    else if (velho.data !== filho.data) velho.data = filho.data;
  });
  for (const velho of velhos.slice(novos.length)) velho.remove();
}

/** Liga uma tela no navegador: redesenha a cada mudança de estado e trata os cliques. */
export function montar(Componente, { molde, props, imagens, alvo = document.body }) {
  // Variação da tela pela URL, por exemplo ?estado=Senha+errada
  const pedidas = Object.fromEntries(new URLSearchParams(location.search));
  const tela = new Componente({ ...props, ...pedidas });
  tela.props = { ...props, ...pedidas };
  const arvore = lerMolde(molde);
  let acoes = [];

  const redesenhar = () => {
    acoes = [];
    const novo = document.createElement("template");
    novo.innerHTML = ligar(desenhar(arvore, tela.renderVals(), acoes), imagens);
    igualarFilhos(alvo, novo.content);
  };

  tela.aoMudar = redesenhar;
  alvo.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-acao]");
    if (botao) acoes[Number(botao.dataset.acao)]?.();
  });
  redesenhar();
}
