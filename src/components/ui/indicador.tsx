import type { ReactNode } from "react";
import { Cartao } from "@/components/ui/cartao";

/** Um número do painel: o que é, quanto é e o que ele quer dizer. */
export function Indicador({
  rotulo,
  valor,
  children,
}: {
  rotulo: string;
  valor: string;
  children?: ReactNode;
}) {
  return (
    <Cartao aria-label={rotulo} className="flex min-w-0 flex-col gap-1 max-sm:p-4">
      <p className="text-mini text-apoio sm:text-corpo">{rotulo}</p>
      <p className="text-secao font-bold tracking-tight whitespace-nowrap text-forte sm:text-titulo">
        {valor}
      </p>
      {children && <div className="text-mini text-apoio">{children}</div>}
    </Cartao>
  );
}
