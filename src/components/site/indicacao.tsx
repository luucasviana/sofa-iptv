"use client";

import { Ticket } from "lucide-react";
import { useEffect } from "react";
import { Recusado } from "@/components/demonstracao/carregado";
import { PaginaDoSite } from "@/components/site/pagina";
import { Esqueleto } from "@/components/ui/esqueleto";
import { ver_cupom } from "@/lib/dados";
import { useDados } from "@/lib/dados/use-dados";
import { guardar, lerMemoria } from "@/lib/demonstracao/memoria";

/** O site aberto pelo link de um parceiro: confere o cupom e guarda para a hora de pagar. */
export function SiteDoParceiro({ cupom }: { cupom: string }) {
  const { dados, erro } = useDados(`cupom:${cupom}`, () => ver_cupom(cupom));

  useEffect(() => {
    if (dados && lerMemoria().cupom?.cupom !== dados.cupom) {
      guardar({ cupom: { cupom: dados.cupom, parceiro: dados.parceiro } });
    }
  }, [dados]);

  return (
    <PaginaDoSite
      desconto={dados?.desconto_pct}
      indicacao={
        erro ? (
          <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-10">
            <Recusado erro={erro}>
              Você pode conhecer o SofáIPTV e assinar do mesmo jeito, sem o desconto.
            </Recusado>
          </div>
        ) : (
          <aside aria-label="Indicação" className="border-b border-principal/45 bg-principal-fundo">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
              <div className="flex gap-3.5">
                <Ticket aria-hidden="true" className="mt-0.5 size-5.5 shrink-0 text-principal" />
                {dados ? (
                  <div>
                    <p className="font-semibold text-forte">
                      Você veio pela indicação de {dados.parceiro}
                      {dados.desconto_pct > 0
                        ? ` e ganhou ${dados.desconto_pct}% de desconto.`
                        : "."}
                    </p>
                    <p className="text-corpo text-texto">
                      O cupom já fica guardado neste aparelho e entra sozinho na hora de pagar.
                    </p>
                  </div>
                ) : (
                  <div role="status" className="flex flex-col gap-2">
                    <span className="sr-only">Conferindo o cupom do link</span>
                    <Esqueleto className="h-5 w-64" />
                    <Esqueleto className="h-4 w-52" />
                  </div>
                )}
              </div>
              {dados && (
                <p className="flex w-fit items-center gap-2.5 rounded-cartao border border-dashed border-principal bg-fundo px-4 py-2 text-corpo">
                  Cupom{" "}
                  <strong className="font-mono text-base font-semibold text-forte">
                    {dados.cupom}
                  </strong>
                </p>
              )}
            </div>
          </aside>
        )
      }
    />
  );
}
