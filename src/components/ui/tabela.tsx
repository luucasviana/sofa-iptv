import type { ReactNode } from "react";
import { classes } from "@/lib/classes";

export type Coluna<T> = {
  id: string;
  titulo: string;
  celula: (linha: T) => ReactNode;
  /** Valores em dinheiro e contagens ficam à direita. */
  direita?: boolean;
  /** Linha de total, no pé da tabela. */
  total?: ReactNode;
};

const LADO = "tabela:px-3 tabela:first:pl-5 tabela:last:pr-5";

/**
 * Tabela quando há largura, cartões quando não há, sem rolagem para o lado. Quem decide é o espaço em
 * volta, não o tamanho da janela. `estreita` é para poucas colunas: vira tabela mais cedo. Com
 * `cartao`, a versão apertada é desenhada pela tela.
 */
export function Tabela<T>({
  legenda,
  colunas,
  linhas,
  chave,
  cartao,
  destacada,
  estreita,
}: {
  legenda: string;
  colunas: Coluna<T>[];
  linhas: T[];
  chave: (linha: T) => string;
  cartao?: (linha: T) => ReactNode;
  destacada?: (linha: T) => boolean;
  estreita?: boolean;
}) {
  const temTotal = colunas.some((coluna) => coluna.total !== undefined);
  return (
    <div className={estreita ? "@container/estreita" : "@container/larga"}>
      {cartao && (
        <ul aria-label={legenda} className="grid gap-3 @2xl:grid-cols-2 tabela:hidden">
          {linhas.map((linha) => (
            <li
              key={chave(linha)}
              className="flex min-w-0 flex-col rounded-cartao border border-borda bg-superficie p-4"
            >
              {cartao(linha)}
            </li>
          ))}
        </ul>
      )}
      <table className={classes("w-full text-corpo tabela:table", cartao ? "hidden" : "block")}>
        <caption className="sr-only">{legenda}</caption>
        <thead className="sr-only tabela:not-sr-only tabela:table-header-group">
          <tr>
            {colunas.map((coluna) => (
              <th
                key={coluna.id}
                scope="col"
                className={classes(
                  "border-b border-borda py-2.5 text-mini font-semibold text-apoio",
                  LADO,
                  coluna.direita ? "text-right" : "text-left",
                )}
              >
                {coluna.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="flex flex-col gap-3 tabela:table-row-group">
          {linhas.map((linha) => (
            <tr
              key={chave(linha)}
              className={classes(
                "block rounded-cartao border border-borda bg-superficie p-3 tabela:table-row tabela:border-0",
                destacada?.(linha) ? "tabela:bg-principal-fundo" : "tabela:bg-transparent",
              )}
            >
              {colunas.map((coluna) => (
                <td
                  key={coluna.id}
                  className={classes(
                    "flex items-center justify-between gap-4 py-1.5 tabela:table-cell tabela:border-b tabela:border-borda-suave tabela:py-2.5",
                    LADO,
                    coluna.direita && "tabela:text-right",
                  )}
                >
                  <span aria-hidden="true" className="text-mini text-discreto tabela:hidden">
                    {coluna.titulo}
                  </span>
                  {coluna.celula(linha)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {temTotal && (
          <tfoot className="hidden bg-rebaixado font-semibold text-forte tabela:table-footer-group">
            <tr>
              {colunas.map((coluna) => (
                <td
                  key={coluna.id}
                  className={classes("py-4", LADO, coluna.direita && "text-right")}
                >
                  {coluna.total}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
