"use client";

import { Etiqueta } from "@/components/ui/opcao";
import { classes } from "@/lib/classes";
import { useMemoria } from "@/lib/demonstracao/use-memoria";
import { reais } from "@/lib/formatos";

// Os preços vêm de ofertas(): a cópia gerada na build e, depois que a pessoa abre a demonstração, a
// última resposta do banco dela. Assim esta página não precisa baixar o banco.
const usePlanos = () => {
  const { planos, teste_dias } = useMemoria().ofertas;
  return { planos, dias: teste_dias, preco: (c: string) => planos.find((p) => p.codigo === c) };
};

/** Mesma conta do banco: o desconto arredonda meio centavo para cima. */
const comDesconto = (centavos: number, porcento: number) =>
  centavos - Math.round((centavos * porcento) / 100);

export function APartirDe({ desconto = 0 }: { desconto?: number }) {
  const { planos } = usePlanos();
  const menor = planos.reduce<(typeof planos)[number] | null>(
    (melhor, p) => (melhor && melhor.preco_centavos <= p.preco_centavos ? melhor : p),
    null,
  );
  if (!menor) return null;
  if (desconto > 0) {
    return `Depois do teste: a partir de ${reais(comDesconto(menor.preco_centavos, desconto))} no primeiro pagamento, já com o seu desconto.`;
  }
  return `Depois do teste: a partir de ${reais(menor.preco_centavos)}${menor.codigo === "mensal" ? " por mês" : ""}, no Pix.`;
}

export function TituloDosPlanos() {
  const { dias } = usePlanos();
  return dias ? `Teste ${dias} dias grátis. Depois, escolha um plano.` : "Escolha um plano.";
}

export function PlanosDoSite() {
  const { planos, preco } = usePlanos();
  const mensal = preco("mensal")?.preco_centavos;

  function detalhes(plano: (typeof planos)[number]) {
    if (plano.codigo === "mensal") {
      return {
        lado: "por mês",
        embaixo: `Em um ano, sai por ${reais(plano.preco_centavos * 12)}.`,
      };
    }
    if (plano.codigo === "vitalicio") {
      return { lado: "pague uma vez", embaixo: "Sem data para acabar." };
    }
    const economia = mensal ? mensal * 12 - plano.preco_centavos : 0;
    return {
      lado: `${reais(plano.por_mes_centavos ?? 0)} por mês`,
      embaixo:
        economia > 0 ? `${reais(economia)} a menos que 12 meses no mensal.` : "Um ano de acesso.",
    };
  }

  return (
    <ul className="grid gap-4 text-left md:grid-cols-3 lg:gap-6">
      {planos.map((plano) => {
        const { lado, embaixo } = detalhes(plano);
        return (
          <li
            key={plano.codigo}
            className={classes(
              "flex flex-col gap-2 rounded-cartao border p-5 lg:p-7",
              plano.destaque
                ? "border-principal bg-principal-fundo outline-1 outline-principal"
                : "border-borda bg-superficie",
            )}
          >
            <h3 className="flex min-h-7 flex-wrap items-center justify-between gap-2 font-semibold">
              {plano.nome}
              {plano.destaque && <Etiqueta>Mais vantajoso</Etiqueta>}
            </h3>
            <p className="flex flex-wrap items-baseline gap-x-2.5">
              <span className="text-chamada font-bold tracking-tight text-forte">
                {reais(plano.preco_centavos)}
              </span>
              <span
                className={classes("text-corpo", plano.destaque ? "text-principal" : "text-apoio")}
              >
                {lado}
              </span>
            </p>
            <p className="text-corpo text-apoio">{embaixo}</p>
          </li>
        );
      })}
    </ul>
  );
}
