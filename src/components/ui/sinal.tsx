import { Check, Clock } from "lucide-react";
import { classes } from "@/lib/classes";

const TIPOS = {
  feito: { icone: Check, cor: "bg-principal text-tinta" },
  recebido: { icone: Check, cor: "bg-certo text-tinta" },
  espera: { icone: Clock, cor: "bg-principal-fundo text-principal" },
};

/** Símbolo grande que abre uma página de resultado. */
export function Sinal({ tipo }: { tipo: keyof typeof TIPOS }) {
  const { icone: Icone, cor } = TIPOS[tipo];
  return (
    <span
      aria-hidden="true"
      className={classes("flex size-22 items-center justify-center rounded-pilula", cor)}
    >
      <Icone className="size-11" strokeWidth={2.5} />
    </span>
  );
}
