import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Linha de lista que abre outra página: título, detalhe e o que vier à direita. */
export function LinhaLista({
  href,
  titulo,
  detalhe,
  lado,
}: {
  href: string;
  titulo: string;
  detalhe?: string;
  lado?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-14 items-center gap-3 rounded-cartao px-3 py-2 transition-colors hover:bg-borda-suave"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-forte">{titulo}</span>
        {detalhe && <span className="block text-mini text-apoio">{detalhe}</span>}
      </span>
      {lado}
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-discreto" />
    </Link>
  );
}
