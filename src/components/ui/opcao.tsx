import type { ComponentProps, ReactNode } from "react";
import { classes } from "@/lib/classes";

/** Uma escolha entre várias, em cartão. Use dentro de <fieldset>, todas com o mesmo `name`. */
export function Opcao({
  titulo,
  detalhe,
  lado,
  selo,
  className,
  ...resto
}: Omit<ComponentProps<"input">, "type"> & {
  titulo: string;
  detalhe?: string;
  lado?: ReactNode;
  selo?: string;
}) {
  return (
    <label
      className={classes(
        "relative flex min-h-14 cursor-pointer items-center gap-3.5 rounded-cartao border border-borda bg-superficie px-4 py-3 transition-colors hover:border-discreto has-checked:border-principal has-checked:bg-principal-fundo has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-principal",
        className,
      )}
    >
      <input type="radio" className="peer sr-only" {...resto} />
      <span
        aria-hidden="true"
        className="flex size-5 shrink-0 items-center justify-center rounded-pilula border-2 border-discreto after:size-2.5 after:rounded-pilula peer-checked:border-principal peer-checked:after:bg-principal"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-forte">{titulo}</span>
        {detalhe && <span className="block text-mini text-apoio">{detalhe}</span>}
      </span>
      {lado && <span className="text-destaque font-bold whitespace-nowrap text-forte">{lado}</span>}
      {selo && <Etiqueta className="absolute -top-3 right-3">{selo}</Etiqueta>}
    </label>
  );
}

/** Etiqueta amarela de destaque: "Mais vantajoso". */
export function Etiqueta({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={classes(
        "rounded-pilula bg-principal px-2.5 py-0.5 text-mini font-bold whitespace-nowrap text-tinta",
        className,
      )}
    >
      {children}
    </span>
  );
}
