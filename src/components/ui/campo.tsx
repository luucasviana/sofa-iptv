import { Search } from "lucide-react";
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

/** Campo de texto com rótulo sempre visível em cima. `antes` e `depois` mostram "R$", "%" ou "dias". */
export function Campo({
  rotulo,
  ajuda,
  erro,
  antes,
  depois,
  className,
  ...resto
}: ComponentProps<"input"> & Extras & { antes?: string; depois?: string }) {
  const id = useId();
  return (
    <Moldura id={id} rotulo={rotulo} ajuda={ajuda} erro={erro}>
      <span className="relative block">
        {antes && (
          <span aria-hidden="true" className="absolute inset-y-0 left-3.5 flex items-center">
            {antes}
          </span>
        )}
        <input
          {...ligacoes(id, { ajuda, erro })}
          className={classes(
            CAIXA,
            "h-13",
            antes && "pl-11",
            depois && "pr-14",
            erro ? "border-erro" : "border-borda",
            className,
          )}
          {...resto}
        />
        {depois && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 right-3.5 flex items-center text-apoio"
          >
            {depois}
          </span>
        )}
      </span>
    </Moldura>
  );
}

/** Busca com a lupa dentro. O rótulo fica só para leitor de tela. */
export function CampoBusca({
  rotulo,
  className,
  ...resto
}: Omit<ComponentProps<"input">, "type"> & { rotulo: string }) {
  return (
    <span className={classes("relative block", className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-discreto"
      />
      <input
        type="search"
        aria-label={rotulo}
        className={classes(CAIXA, "h-11 border-borda pl-10")}
        {...resto}
      />
    </span>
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
  ajuda,
  compacta,
  className,
  ...resto
}: ComponentProps<"select"> & {
  rotulo: string;
  opcoes: (string | { valor: string; titulo: string })[];
  ajuda?: string;
  compacta?: boolean;
}) {
  const id = useId();
  const campo = (
    <select
      id={id}
      aria-label={compacta ? rotulo : undefined}
      aria-describedby={ajuda && !compacta ? `${id}-nota` : undefined}
      className={classes(
        "rounded-cartao border border-borda bg-superficie px-3 text-forte",
        compacta ? "h-11 text-corpo" : "h-13 w-full text-base",
        className,
      )}
      {...resto}
    >
      {opcoes.map((opcao) =>
        typeof opcao === "string" ? (
          <option key={opcao}>{opcao}</option>
        ) : (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.titulo}
          </option>
        ),
      )}
    </select>
  );
  return compacta ? (
    campo
  ) : (
    <Moldura id={id} rotulo={rotulo} ajuda={ajuda}>
      {campo}
    </Moldura>
  );
}
