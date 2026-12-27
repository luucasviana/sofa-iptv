// Planilha em CSV do jeito que o Excel em português abre: ponto e vírgula, e a marca de UTF-8 no começo.

type Valor = string | number | null;

function celula(valor: Valor) {
  let texto = String(valor ?? "");
  // Texto que começa como fórmula rodaria ao abrir a planilha: o apóstrofo segura.
  if (typeof valor === "string" && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return /[";\n\r]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

export const emCsv = (linhas: Valor[][]) =>
  `\uFEFF${linhas.map((linha) => linha.map(celula).join(";")).join("\r\n")}\r\n`;

export function baixarPlanilha(nome: string, linhas: Valor[][]) {
  const endereco = URL.createObjectURL(new Blob([emCsv(linhas)], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = endereco;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(endereco), 1000);
}
