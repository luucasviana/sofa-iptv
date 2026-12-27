import { CircleAlert, CircleCheck, Clock, Info } from "lucide-react";
import type { ReactNode } from "react";
import { classes } from "@/lib/classes";

export type TomAviso = "certo" | "info" | "atencao" | "erro";

const TONS = {
  certo: { icone: CircleCheck, caixa: "bg-certo-fundo border-certo/45", cor: "text-certo" },
  info: { icone: Info, caixa: "bg-info-fundo border-info/45", cor: "text-info" },
  atencao: { icone: Clock, caixa: "bg-atencao-fundo border-atencao/45", cor: "text-atencao" },
  erro: { icone: CircleAlert, caixa: "bg-erro-fundo border-erro/45", cor: "text-erro" },
} satisfies Record<TomAviso, unknown>;

/** Faixa de aviso: ícone, título e uma frase. */
export function Aviso({
  tom = "info",
  titulo,
  children,
}: {
  tom?: TomAviso;
  titulo: string;
  children?: ReactNode;
}) {
  const { icone: Icone, caixa, cor } = TONS[tom];
  return (
    <div
      role={tom === "erro" ? "alert" : "status"}
      className={classes("flex gap-3 rounded-cartao border p-4", caixa)}
    >
      <Icone aria-hidden="true" className={classes("mt-0.5 size-5 shrink-0", cor)} />
      <div className="min-w-0">
        <p className="font-semibold text-forte">{titulo}</p>
        {children && <div className="text-corpo text-texto">{children}</div>}
      </div>
    </div>
  );
}
