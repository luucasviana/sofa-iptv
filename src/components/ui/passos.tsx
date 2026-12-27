import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { classes } from "@/lib/classes";

/** Passos numerados de uma explicação. */
export function Passos({
  passos,
  className,
}: {
  passos: { id: string; titulo?: string; texto: ReactNode }[];
  className?: string;
}) {
  return (
    <ol className={classes("flex flex-col gap-4", className)}>
      {passos.map(({ id, titulo, texto }, i) => (
        <li key={id} className="flex gap-3.5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-pilula bg-principal-fundo text-corpo font-bold text-principal"
          >
            {i + 1}
          </span>
          <div className="min-w-0 pt-1 text-corpo text-pretty text-apoio">
            {titulo && <p className="font-semibold text-forte">{titulo}</p>}
            {texto}
          </div>
        </li>
      ))}
    </ol>
  );
}

export type Etapa = {
  titulo: string;
  detalhe: string;
  situacao: "feita" | "agora" | "depois";
};

/** Andamento de um pedido: o que já foi, o que está acontecendo e o que falta. */
export function Andamento({ etapas }: { etapas: Etapa[] }) {
  return (
    <ol className="flex flex-col rounded-cartao border border-borda bg-superficie p-4">
      {etapas.map(({ titulo, detalhe, situacao }, i) => (
        <li
          key={titulo}
          aria-current={situacao === "agora" ? "step" : undefined}
          className="relative flex gap-3 pb-5 last:pb-0"
        >
          {i < etapas.length - 1 && (
            <span
              aria-hidden="true"
              className={classes(
                "absolute top-6 bottom-0 left-3 w-0.5 -translate-x-1/2",
                situacao === "feita" ? "bg-certo" : "bg-borda",
              )}
            />
          )}
          <span
            aria-hidden="true"
            className={classes(
              "flex size-6 shrink-0 items-center justify-center rounded-pilula border-2",
              situacao === "feita" && "border-certo bg-certo text-tinta",
              situacao === "agora" &&
                "border-principal after:size-2.5 after:rounded-pilula after:bg-principal",
              situacao === "depois" && "border-borda",
            )}
          >
            {situacao === "feita" && <Check className="size-4" strokeWidth={3} />}
          </span>
          <div className="min-w-0">
            <p
              className={classes(
                "text-corpo font-semibold",
                situacao === "depois" ? "text-apoio" : "text-forte",
              )}
            >
              {titulo}
              {situacao === "feita" && <span className="sr-only"> (feito)</span>}
            </p>
            <p className="text-mini break-words text-apoio">{detalhe}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
