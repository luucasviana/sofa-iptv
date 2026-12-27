import type { ReactNode } from "react";

/**
 * Moldura de uma Tabela: título ou filtro no alto, linhas até a borda e paginação embaixo. A moldura
 * some quando a Tabela vira cartões, para não ficar cartão dentro de cartão. `estreita` acompanha a
 * da Tabela.
 */
export function Quadro({
  rotulo,
  alto,
  rodape,
  estreita,
  children,
}: {
  rotulo: string;
  alto?: ReactNode;
  rodape?: ReactNode;
  estreita?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={estreita ? "@container/estreita" : "@container/larga"}>
      <section
        aria-label={rotulo}
        className="flex flex-col gap-4 tabela:gap-0 tabela:rounded-cartao tabela:border tabela:border-borda tabela:bg-superficie"
      >
        {alto && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 tabela:min-h-14 tabela:border-b tabela:border-borda tabela:px-5">
            {alto}
          </div>
        )}
        {children}
        {rodape && <div className="tabela:px-5 tabela:py-4">{rodape}</div>}
      </section>
    </div>
  );
}
