/** Junta classes e ignora o que for falso. */
export function classes(...partes: (string | false | null | undefined)[]) {
  return partes.filter(Boolean).join(" ");
}
