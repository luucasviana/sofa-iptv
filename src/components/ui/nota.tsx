import { Info, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { classes } from "@/lib/classes";

/** Explicação que fica sempre na tela. Para o que acabou de acontecer, use o Aviso. */
export function Nota({
  icone: Icone = Info,
  destaque,
  children,
}: {
  icone?: LucideIcon;
  destaque?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={classes(
        "flex gap-3 rounded-cartao border p-3.5 text-mini text-pretty",
        destaque
          ? "border-principal/45 bg-principal-fundo text-texto"
          : "border-borda-suave bg-rebaixado text-apoio",
      )}
    >
      {!destaque && <Icone aria-hidden="true" className="mt-px size-4.5 shrink-0 text-discreto" />}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
