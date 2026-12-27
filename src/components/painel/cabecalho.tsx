import type { ReactNode } from "react";

/** Título da página do painel, com as ações dela ao lado. */
export function Cabecalho({
  titulo,
  texto,
  children,
}: {
  titulo: string;
  texto: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-titulo font-bold tracking-tight">{titulo}</h1>
        <p className="max-w-[90ch] text-corpo text-pretty text-apoio">{texto}</p>
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </header>
  );
}
