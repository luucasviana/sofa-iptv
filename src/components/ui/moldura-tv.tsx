import type { ReactNode } from "react";

/** Televisão: recebe qualquer conteúdo em 16:9. `semPe` é para fotos lado a lado. */
export function MolduraTv({ children, semPe }: { children: ReactNode; semPe?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <div className="w-full rounded-cartao border border-borda bg-moldura p-1.5 shadow-tela sm:p-2.5">
        <div className="relative aspect-video overflow-hidden rounded-botao bg-fundo">
          {children}
        </div>
      </div>
      {!semPe && (
        <>
          <div aria-hidden="true" className="h-3 w-24 bg-borda-suave sm:h-5 sm:w-40" />
          <div aria-hidden="true" className="h-1.5 w-44 rounded-pilula bg-borda sm:w-72" />
        </>
      )}
    </div>
  );
}
