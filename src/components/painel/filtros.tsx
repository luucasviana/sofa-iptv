"use client";

import { Selecao } from "@/components/ui/campo";
import { painel_parceiros, planos } from "@/lib/dados";
import { useDados } from "@/lib/dados/use-dados";

/** Plano e cupom, com as opções que existem no banco. */
export function FiltrosDeVenda({
  plano,
  cupom,
  aoMudarPlano,
  aoMudarCupom,
}: {
  plano: string;
  cupom: string;
  aoMudarPlano: (plano: string) => void;
  aoMudarCupom: (cupom: string) => void;
}) {
  const { dados } = useDados("filtros", async () => {
    const [dosPlanos, parceiros] = await Promise.all([planos(), painel_parceiros()]);
    return {
      planos: dosPlanos.map((p) => ({ valor: p.codigo as string, titulo: `Plano: ${p.nome}` })),
      cupons: parceiros.map((p) => ({ valor: p.cupom, titulo: `Cupom: ${p.cupom}` })),
    };
  });
  return (
    <>
      <Selecao
        compacta
        rotulo="Plano"
        opcoes={[{ valor: "", titulo: "Plano: todos" }, ...(dados?.planos ?? [])]}
        value={plano}
        onChange={(e) => aoMudarPlano(e.target.value)}
      />
      <Selecao
        compacta
        rotulo="Cupom"
        opcoes={[
          { valor: "", titulo: "Cupom: todos" },
          ...(dados?.cupons ?? []),
          { valor: "sem", titulo: "Sem cupom" },
        ]}
        value={cupom}
        onChange={(e) => aoMudarCupom(e.target.value)}
      />
    </>
  );
}
