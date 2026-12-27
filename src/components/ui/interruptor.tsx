import type { ComponentProps } from "react";
import { classes } from "@/lib/classes";

/** Liga e desliga, com o nome e o efeito ao lado. */
export function Interruptor({
  rotulo,
  detalhe,
  rotuloEscondido,
  ligado,
  aoMudar,
  className,
  ...resto
}: Omit<ComponentProps<"input">, "type" | "checked" | "onChange"> & {
  rotulo: string;
  detalhe?: string;
  /** O nome já está escrito ao lado: aqui fica só para leitor de tela. */
  rotuloEscondido?: boolean;
  ligado: boolean;
  aoMudar?: (ligado: boolean) => void;
}) {
  return (
    <label
      className={classes(
        "flex min-h-11 cursor-pointer items-center justify-between gap-4 has-disabled:cursor-not-allowed",
        className,
      )}
    >
      <span className={rotuloEscondido ? "sr-only" : "min-w-0"}>
        <span className="block text-corpo font-semibold text-forte">{rotulo}</span>
        {detalhe && <span className="block text-mini text-apoio">{detalhe}</span>}
      </span>
      <span className="relative inline-flex h-7 w-12 shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={ligado}
          aria-checked={ligado}
          onChange={(evento) => aoMudar?.(evento.target.checked)}
          className="peer sr-only"
          {...resto}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-pilula bg-borda transition-colors peer-checked:bg-principal peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-principal peer-disabled:opacity-50"
        />
        <span
          aria-hidden="true"
          className="absolute top-1 left-1 size-5 rounded-pilula bg-forte transition-transform peer-checked:translate-x-5"
        />
      </span>
    </label>
  );
}
