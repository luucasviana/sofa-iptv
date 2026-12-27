import type { ReactNode } from "react";
import { Marca } from "@/components/ui/marca";

/** Página de entrada nos painéis: uma coluna no meio, com a marca em cima. */
export const MolduraDaEntrada = ({
  legenda,
  children,
}: {
  legenda: string;
  children: ReactNode;
}) => (
  <div className="relative overflow-hidden">
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-72 left-1/2 h-144 w-4xl max-w-full -translate-x-1/2 rounded-pilula bg-principal-fundo opacity-70 blur-3xl max-lg:hidden"
    />
    <main className="relative mx-auto flex max-w-md flex-col gap-6 px-4 pt-6 pb-16 sm:px-0 lg:pt-20">
      <Marca legenda={legenda} />
      {children}
    </main>
  </div>
);
