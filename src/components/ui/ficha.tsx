import type { ReactNode } from "react";
import { classes } from "@/lib/classes";

/** Dados em duas colunas: o nome à esquerda, o valor à direita. */
export function Ficha({
  dados,
  className,
}: {
  dados: { rotulo: string; valor: ReactNode }[];
  className?: string;
}) {
  return (
    <dl
      className={classes(
        "flex flex-col gap-2.5 rounded-cartao border border-borda bg-superficie p-4 text-corpo",
        className,
      )}
    >
      {dados.map(({ rotulo, valor }) => (
        <div key={rotulo} className="flex justify-between gap-4">
          <dt className="shrink-0 text-discreto">{rotulo}</dt>
          <dd className="min-w-0 text-right font-semibold break-words text-forte">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}
