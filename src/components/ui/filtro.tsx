import { classes } from "@/lib/classes";

/** Filtro de uma lista, com quantos há em cada opção. No celular quebra em botões; no computador, vira uma linha de abas. */
export function Filtro<T extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
}: {
  rotulo: string;
  opcoes: { valor: T; titulo: string; contagem: number }[];
  valor: T;
  aoMudar: (valor: T) => void;
}) {
  return (
    <fieldset className="flex flex-wrap gap-2 lg:gap-x-1 lg:gap-y-0">
      <legend className="sr-only">{rotulo}</legend>
      {opcoes.map((opcao) => {
        const ativo = opcao.valor === valor;
        return (
          <button
            key={opcao.valor}
            type="button"
            aria-pressed={ativo}
            onClick={() => aoMudar(opcao.valor)}
            className={classes(
              "inline-flex min-h-11 items-center gap-2 rounded-botao border px-3 text-corpo font-semibold whitespace-nowrap transition-colors lg:min-h-13 lg:rounded-none lg:border-x-0 lg:border-t-0 lg:border-b-2 lg:bg-transparent",
              ativo
                ? "border-principal bg-principal-fundo text-forte"
                : "border-borda bg-superficie text-apoio hover:text-forte lg:border-transparent",
            )}
          >
            {opcao.titulo}
            <span className="font-normal text-apoio lg:rounded-botao lg:bg-borda-suave lg:px-2 lg:py-0.5 lg:text-mini lg:font-semibold">
              {opcao.contagem}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
