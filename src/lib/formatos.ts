// Dinheiro, datas e telefones como as telas mostram. "Hoje" chega sempre de fora, porque quem sabe
// que dia é hoje é o banco, nunca o navegador.

const SAO_PAULO = "America/Sao_Paulo";
const dinheiro = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const inteiro = new Intl.NumberFormat("pt-BR");
const partes = new Intl.DateTimeFormat("pt-BR", {
  timeZone: SAO_PAULO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export const reais = (centavos: number) => dinheiro.format(centavos / 100);
export const numero = (valor: number) => inteiro.format(valor);

/** "1 venda", "3 vendas". */
export const contar = (quantos: number, um: string, varios: string) =>
  `${numero(quantos)} ${quantos === 1 ? um : varios}`;

const plano = (texto: string) => {
  const [ano, mes, dia] = texto.split("-");
  return { dia, mes, ano, hora: "" };
};

function separar(data: string) {
  if (data.length === 10) return plano(data);
  const p = Object.fromEntries(partes.formatToParts(new Date(data)).map((x) => [x.type, x.value]));
  return { dia: p.day, mes: p.month, ano: p.year, hora: `${p.hour}:${p.minute}` };
}

/** 03/12/2026 */
export const data = (texto: string) => {
  const { dia, mes, ano } = separar(texto);
  return `${dia}/${mes}/${ano}`;
};

/** 03/12 */
export const dataCurta = (texto: string) => {
  const { dia, mes } = separar(texto);
  return `${dia}/${mes}`;
};

/** 10:42 */
export const hora = (texto: string) => separar(texto).hora;

/** 03/12, 10:42 */
export const dataHora = (texto: string) => `${dataCurta(texto)}, ${hora(texto)}`;

export const diaIso = (texto: string) => {
  const { dia, mes, ano } = separar(texto);
  return `${ano}-${mes}-${dia}`;
};

export function somarDias(dia: string, dias: number) {
  const conta = new Date(`${dia}T00:00:00Z`);
  conta.setUTCDate(conta.getUTCDate() + dias);
  return conta.toISOString().slice(0, 10);
}

/** "hoje, 09:58", "ontem, 22:40" ou "28/11, 21:10". */
export function quando(texto: string, hoje: string) {
  const dia = diaIso(texto);
  if (dia === hoje) return `hoje, ${hora(texto)}`;
  if (dia === somarDias(hoje, -1)) return `ontem, ${hora(texto)}`;
  return dataHora(texto);
}

/** "Quinta-feira, 03/12/2026" */
export function dataPorExtenso(dia: string) {
  const semana = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${dia}T00:00:00Z`),
  );
  return `${maiuscula(semana)}, ${data(dia)}`;
}

export const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** (00) 9 0000-0101 */
export function celular(numeros: string) {
  const [, ddd, nove, meio, fim] = /^(\d\d)(\d?)(\d{4})(\d{4})$/.exec(numeros) ?? [];
  return ddd ? `(${ddd}) ${nove ? `${nove} ` : ""}${meio}-${fim}` : numeros;
}

/** (00) 9••••-7731: a lista do painel não precisa do número inteiro. */
export const celularEscondido = (numeros: string) =>
  `(${numeros.slice(0, 2)}) ${numeros.length === 11 ? numeros[2] : ""}••••-${numeros.slice(-4)}`;

/** Arruma o celular enquanto a pessoa digita: (00) 90000-0202 */
export function digitarCelular(texto: string) {
  const n = texto.replace(/\D/g, "").slice(0, 11);
  if (n.length <= 2) return n;
  const corte = n.length > 10 ? 7 : 6;
  return `(${n.slice(0, 2)}) ${n.slice(2, corte)}${n.length > corte ? `-${n.slice(corte)}` : ""}`;
}

/** Código da TV com os dois-pontos no lugar: 0E:10:20:30:40:5D */
export const digitarCodigo = (texto: string) =>
  texto
    .toUpperCase()
    .replace(/[^0-9A-F]/g, "")
    .slice(0, 12)
    .replace(/(..)(?=.)/g, "$1:");

export const iniciais = (nome: string) => {
  const nomes = nome.trim().split(/\s+/);
  const ultimo = nomes.length > 1 ? nomes.at(-1) : "";
  return `${nomes[0]?.[0] ?? ""}${ultimo?.[0] ?? ""}`.toUpperCase();
};

/** "69,90" ou "R$ 1.069,90" em centavos. Vazio quando não é um valor. */
export function centavos(texto: string) {
  const limpo = texto.replace(/[R$\s.]/g, "").replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(limpo) ? Math.round(Number(limpo) * 100) : null;
}

export const paraDigitar = (valor: number) => (valor / 100).toFixed(2).replace(".", ",");
