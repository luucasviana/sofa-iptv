// Troca cada color-mix(in oklch, ...) do desenho pela cor já calculada.
// Os navegadores discordam quando uma das cores é quase cinza: uns usam o matiz dela, outros ignoram.
// O desenho foi feito no Chromium, que ignora. Com a conta pronta, a tela fica igual em todos.

const CROMA_DE_CINZA = 0.02;
const MISTURA = /color-mix\(in oklch, (#[0-9a-f]{6}) (\d+)%, (#[0-9a-f]{6})\)/gi;

function paraOklch(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const canal = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    C,
    H: C < CROMA_DE_CINZA ? null : Math.atan2(B, A),
  };
}

function paraHex({ L, C, H }) {
  const A = C * Math.cos(H);
  const B = C * Math.sin(H);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const canais = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const hex = canais.map((linear) => {
    const canal = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
    const byte = Math.round(Math.min(1, Math.max(0, canal)) * 255);
    return byte.toString(16).padStart(2, "0");
  });
  return `#${hex.join("")}`;
}

/** Mistura `parte` (0 a 1) de `cor` com `fundo`. */
export function misturar(cor, parte, fundo) {
  const a = paraOklch(cor);
  const b = paraOklch(fundo);
  const entre = (x, y) => x * parte + y * (1 - parte);
  let H = a.H ?? b.H ?? 0;
  if (a.H !== null && b.H !== null) {
    // Vai de um matiz ao outro pelo caminho mais curto.
    const volta = 2 * Math.PI;
    const distancia = ((b.H - a.H + 3 * Math.PI) % volta) - Math.PI;
    H = a.H + distancia * (1 - parte);
  }
  return paraHex({ L: entre(a.L, b.L), C: entre(a.C, b.C), H });
}

export const calcularCores = (html) =>
  html.replace(MISTURA, (_, cor, parte, fundo) => misturar(cor, Number(parte) / 100, fundo));
