// Comportamento comum a todas as telas geradas: navegação entre telas e avisos para a vitrine.
const naMoldura = window.parent !== window;
const avisar = (tipo, dados) =>
  window.parent.postMessage({ origem: "sofaiptv", tipo, ...dados }, location.origin);

// Fora da vitrine a tela fica no meio da janela.
if (!naMoldura) document.documentElement.classList.add("solta");

let apagar;
/** Clique onde nada acontece: mostra por um instante o que dá para clicar. */
function mostrarClicaveis() {
  document.documentElement.classList.add("mostrar-clicaveis");
  clearTimeout(apagar);
  apagar = setTimeout(() => document.documentElement.classList.remove("mostrar-clicaveis"), 900);
}

document.addEventListener("click", (evento) => {
  const link = evento.target.closest("a[href]");
  if (link) {
    // Ctrl, Shift ou Command: deixa o navegador abrir em outra aba.
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    evento.preventDefault();
    const slug = link.getAttribute("href").split("/").pop();
    if (naMoldura) avisar("abrir", { slug });
    else location.assign(`${slug}.html`);
    return;
  }
  if (evento.target.closest("[data-acao], input, textarea, label")) return;
  mostrarClicaveis();
});

document.addEventListener("submit", (evento) => evento.preventDefault());

document.addEventListener("keydown", (evento) => {
  if (!naMoldura || evento.altKey || evento.ctrlKey || evento.metaKey) return;
  if (evento.target.closest("input, textarea")) return;
  if (evento.key === "ArrowLeft" || evento.key === "ArrowRight") {
    evento.preventDefault();
    avisar("tecla", { tecla: evento.key });
  }
});
