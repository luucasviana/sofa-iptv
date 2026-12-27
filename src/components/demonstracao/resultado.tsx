import type { ReactNode } from "react";
import { Sinal } from "@/components/ui/sinal";

/** Fim de um passo: o símbolo grande, o que aconteceu e o que fazer agora. */
export function Resultado({
  tipo,
  titulo,
  texto,
  children,
}: {
  tipo: "feito" | "recebido" | "espera";
  titulo: string;
  texto: string;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 py-4 text-center">
      <Sinal tipo={tipo} />
      <h1 className="mt-3 text-titulo font-bold tracking-tight">{titulo}</h1>
      <p className="text-pretty text-texto">{texto}</p>
      <div className="mt-3 flex w-full flex-col gap-4 text-left">{children}</div>
    </div>
  );
}
