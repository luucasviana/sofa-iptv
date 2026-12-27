import type { ComponentProps } from "react";
import { classes } from "@/lib/classes";

/** Bloco de conteúdo sobre a superfície. Nunca um dentro do outro. */
export function Cartao({ className, ...resto }: ComponentProps<"section">) {
  return (
    <section
      className={classes("rounded-cartao border border-borda bg-superficie p-5", className)}
      {...resto}
    />
  );
}
