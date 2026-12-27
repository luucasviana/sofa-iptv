import type { ComponentProps } from "react";
import { classes } from "@/lib/classes";

/** Bloco de conteúdo sobre a superfície. Nunca um dentro do outro. `destaque` pede atenção com a borda. */
export function Cartao({
  destaque,
  className,
  ...resto
}: ComponentProps<"section"> & { destaque?: boolean }) {
  return (
    <section
      className={classes(
        "rounded-cartao border bg-superficie p-5",
        destaque ? "border-principal/60" : "border-borda",
        className,
      )}
      {...resto}
    />
  );
}
