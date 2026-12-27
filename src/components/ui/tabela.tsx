import type { ReactNode } from "react";
import { classes } from "@/lib/classes";

export type Coluna<T> = {
  id: string;
  titulo: string;
  celula: (linha: T) => ReactNode;
  /** Valores em dinheiro e contagens ficam à direita. */
  direita?: boolean;
};

/** Tabela no computador. No celular cada linha vira um cartão, sem rolagem para o lado. */
export function Tabela<T>({
  legenda,
  colunas,
  linhas,
  chave,
}: {
  legenda: string;
  colunas: Coluna<T>[];
  linhas: T[];
  chave: (linha: T) => string;
}) {
  return (
    <table className="block w-full text-corpo md:table">
      <caption className="sr-only">{legenda}</caption>
      <thead className="sr-only md:not-sr-only md:table-header-group">
        <tr>
          {colunas.map((coluna) => (
            <th
              key={coluna.id}
              scope="col"
              className={classes(
                "border-b border-borda px-3 py-2.5 text-mini font-semibold text-apoio",
                coluna.direita ? "text-right" : "text-left",
              )}
            >
              {coluna.titulo}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="flex flex-col gap-3 md:table-row-group">
        {linhas.map((linha) => (
          <tr
            key={chave(linha)}
            className="block rounded-cartao border border-borda bg-superficie p-3 md:table-row md:border-0 md:bg-transparent"
          >
            {colunas.map((coluna) => (
              <td
                key={coluna.id}
                className={classes(
                  "flex items-center justify-between gap-4 py-1.5 md:table-cell md:border-b md:border-borda-suave md:px-3 md:py-3",
                  coluna.direita && "md:text-right",
                )}
              >
                <span aria-hidden="true" className="text-mini text-discreto md:hidden">
                  {coluna.titulo}
                </span>
                {coluna.celula(linha)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
