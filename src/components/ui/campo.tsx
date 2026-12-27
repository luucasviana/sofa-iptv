import { type ComponentProps, type ReactNode, useId } from "react";
import { classes } from "@/lib/classes";

const CAIXA =
  "w-full rounded-cartao border bg-superficie px-3.5 text-base text-forte placeholder:text-discreto disabled:opacity-50";

type Extras = {
  rotulo: string;
  ajuda?: ReactNode;
  erro?: string;
};

function Moldura({
  id,
  rotulo,
  ajuda,
  erro,
  children,
}: Extras & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-corpo text-apoio">
        {rotulo}
      </label>
      {children}
      {(erro || ajuda) && (
        <p
          id={`${id}-nota`}
          role={erro ? "alert" : undefined}
          className={classes("text-mini", erro ? "text-erro" : "text-discreto")}
        >
          {erro ?? ajuda}
        </p>
      )}
    </div>
  );
}

function ligacoes(id: string, { ajuda, erro }: Partial<Extras>) {
  return {
    id,
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": erro || ajuda ? `${id}-nota` : undefined,
  };
}

/** Campo de texto com rótulo sempre visível em cima. */
export function Campo({
  rotulo,
  ajuda,
  erro,
  className,
  ...resto
}: ComponentProps<"input"> & Extras) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} ajuda={ajuda} erro={erro}>
      <input
        {...ligacoes(id, { ajuda, erro })}
        className={classes(CAIXA, "h-13", erro ? "border-erro" : "border-borda", className)}
        {...resto}
      />
    </Moldura>
  );
}

/** Campo de texto longo. */
export function AreaTexto({
  rotulo,
  ajuda,
  erro,
  className,
  ...resto
}: ComponentProps<"textarea"> & Extras) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} ajuda={ajuda} erro={erro}>
      <textarea
        {...ligacoes(id, { ajuda, erro })}
        className={classes(
          CAIXA,
          "min-h-28 py-3",
          erro ? "border-erro" : "border-borda",
          className,
        )}
        {...resto}
      />
    </Moldura>
  );
}

/** Lista de opções. Com `compacta`, o rótulo fica só para leitor de tela. */
export function Selecao({
  rotulo,
  opcoes,
  compacta,
  className,
  ...resto
}: ComponentProps<"select"> & { rotulo: string; opcoes: string[]; compacta?: boolean }) {
  const id = useId();
  const campo = (
    <select
      id={id}
      aria-label={compacta ? rotulo : undefined}
      className={classes(
        "rounded-cartao border border-borda bg-superficie px-3 text-forte",
        compacta ? "h-11 text-corpo" : "h-13 w-full text-base",
        className,
      )}
      {...resto}
    >
      {opcoes.map((opcao) => (
        <option key={opcao}>{opcao}</option>
      ))}
    </select>
  );
  return compacta ? (
    campo
  ) : (
    <Moldura id={id} rotulo={rotulo}>
      {campo}
    </Moldura>
  );
}
