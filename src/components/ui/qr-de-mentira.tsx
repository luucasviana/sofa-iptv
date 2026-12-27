const LADO = 25;

/** Os três cantos que fazem o desenho parecer um QR Code. */
function noCanto(x: number, y: number) {
  const dentro = (cx: number, cy: number) => {
    const longe = Math.max(Math.abs(x - cx), Math.abs(y - cy));
    return longe > 4 ? null : longe === 3 || longe <= 1;
  };
  return dentro(3, 3) ?? dentro(LADO - 4, 3) ?? dentro(3, LADO - 4);
}

function desenhar(semente: string) {
  let conta = 7;
  for (const letra of semente) conta = (conta * 31 + letra.charCodeAt(0)) % 2147483647;
  let caminho = "";
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO; x++) {
      conta = (conta * 48271) % 2147483647;
      if (noCanto(x, y) ?? conta % 2 === 0) caminho += `M${x} ${y}h1v1h-1z`;
    }
  }
  return caminho;
}

/**
 * Desenho que lembra um QR Code, mas não guarda nada: os pontos são sorteados e a tarja cobre o meio.
 * Nenhum aplicativo consegue ler, então ninguém paga por engano.
 */
export function QrDeMentira({ semente }: { semente: string }) {
  return (
    <span
      role="img"
      aria-label="Desenho de um QR Code de demonstração. Ele não funciona e não cobra nada."
      className="relative block aspect-square w-full rounded-cartao bg-forte p-[8%]"
    >
      <svg
        viewBox={`0 0 ${LADO} ${LADO}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="size-full"
      >
        <path d={desenhar(semente)} className="fill-tinta" />
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-erro py-2 text-center text-corpo leading-tight font-bold text-tinta"
      >
        DEMONSTRAÇÃO
        <span className="block text-mini">não é um Pix de verdade</span>
      </span>
    </span>
  );
}
