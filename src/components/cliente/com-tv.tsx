"use client";

import type { ReactNode } from "react";
import { FormCodigo } from "@/components/cliente/form-codigo";
import { Esqueleto } from "@/components/ui/esqueleto";
import type { Tv } from "@/lib/dados";
import { useMemoria, useNoNavegador } from "@/lib/demonstracao/use-memoria";

/** Só mostra a página com uma TV identificada. Sem TV, pede o código e a chave ali mesmo. */
export function ComTv({ children }: { children: (tv: Tv) => ReactNode }) {
  const { tv } = useMemoria();
  if (!useNoNavegador()) return <EsperaDoFormulario />;
  // Identificar a TV já guarda na memória, e a página troca sozinha.
  if (!tv) return <FormCodigo inicial={null} aoAchar={() => scrollTo({ top: 0 })} />;
  return children(tv);
}

export const EsperaDoFormulario = () => (
  <div className="flex flex-col gap-5" aria-busy="true">
    <Esqueleto className="h-9 w-3/4" />
    <Esqueleto className="h-5 w-full" />
    <Esqueleto className="h-20 w-full" />
    <Esqueleto className="h-13 w-full" />
    <Esqueleto className="h-13 w-full" />
    <Esqueleto className="h-14 w-full" />
  </div>
);
