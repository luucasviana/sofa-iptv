/** Bolinha com o que está esperando. O texto explica o número para leitor de tela. */
export function Contador({ valor, texto }: { valor: number; texto: string }) {
  if (valor === 0) return null;
  return (
    <span className="flex h-6 min-w-6 items-center justify-center rounded-pilula bg-principal px-1.5 text-mini font-bold text-tinta">
      {valor}
      <span className="sr-only"> {texto}</span>
    </span>
  );
}
