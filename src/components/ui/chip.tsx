import type { ComponentProps } from "react";
import { classes } from "@/lib/classes";

/** Atalho em pílula com contagem. Leva a um trecho da página ou a um filtro. */
export function Chip({
  contagem,
  ativo,
  className,
  children,
  ...resto
}: ComponentProps<"a"> & { contagem?: number; ativo?: boolean }) {
  return (
    <a
      aria-current={ativo ? "true" : undefined}
      className={classes(
        "inline-flex min-h-11 items-center gap-2 rounded-pilula border px-4 text-corpo font-semibold transition-colors",
        ativo
          ? "border-principal bg-principal-fundo text-forte"
          : "border-borda bg-superficie text-texto hover:bg-borda-suave hover:text-forte",
        className,
      )}
      {...resto}
    >
      {children}
      {contagem !== undefined && <span className="font-normal text-discreto">{contagem}</span>}
    </a>
  );
}
