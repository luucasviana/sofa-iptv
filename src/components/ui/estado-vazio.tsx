import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Lugar sem conteúdo: diz o que falta e o que fazer. */
export function EstadoVazio({
  icone: Icone,
  titulo,
  children,
  acao,
}: {
  icone: LucideIcon;
  titulo: string;
  children?: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-cartao border border-dashed border-borda px-5 py-10 text-center">
      <Icone aria-hidden="true" className="size-7 text-discreto" />
      <p className="text-destaque font-semibold text-forte">{titulo}</p>
      {children && <div className="max-w-[45ch] text-corpo text-apoio">{children}</div>}
      {acao}
    </div>
  );
}
