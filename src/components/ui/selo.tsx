import type { ReactNode } from "react";
import { classes } from "@/lib/classes";

export type Tom = "neutro" | "certo" | "info" | "atencao" | "erro";

const FUNDOS: Record<Tom, string> = {
  neutro: "bg-borda-suave",
  certo: "bg-certo-fundo",
  info: "bg-info-fundo",
  atencao: "bg-atencao-fundo",
  erro: "bg-erro-fundo",
};

const BOLINHAS: Record<Tom, string> = {
  neutro: "bg-discreto",
  certo: "bg-certo",
  info: "bg-info",
  atencao: "bg-atencao",
  erro: "bg-erro",
};

/** Selo em pílula, com a bolinha na cor do estado. */
export function Selo({ tom = "neutro", children }: { tom?: Tom; children: ReactNode }) {
  return (
    <span
      className={classes(
        "inline-flex h-7 items-center gap-2 rounded-pilula px-2.5 text-mini font-semibold whitespace-nowrap text-forte",
        FUNDOS[tom],
      )}
    >
      <span aria-hidden="true" className={classes("size-2 rounded-pilula", BOLINHAS[tom])} />
      {children}
    </span>
  );
}
