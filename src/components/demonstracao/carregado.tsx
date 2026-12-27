"use client";

import type { ReactNode } from "react";
import { Aviso } from "@/components/ui/aviso";
import { Botao } from "@/components/ui/botao";
import type { Recusa } from "@/lib/dados";
import type { Consulta } from "@/lib/dados/use-dados";

/** Recusa do banco, com a frase pronta. Some quando não há nada a dizer. */
export function Recusado({ erro, children }: { erro: Recusa | null; children?: ReactNode }) {
  if (!erro) return null;
  return (
    <Aviso tom="erro" titulo={erro.message}>
      {children}
    </Aviso>
  );
}

/** Mostra a espera, o erro com nova tentativa, ou o conteúdo com os dados. */
export function Carregado<R>({
  consulta,
  espera,
  children,
}: {
  consulta: Consulta<R>;
  espera: ReactNode;
  children: (dados: R) => ReactNode;
}) {
  const { dados, erro, repetir } = consulta;
  if (erro) {
    return (
      <Aviso tom="erro" titulo={erro.message}>
        <Botao
          className="mt-3"
          onClick={() => (erro.codigo === "sem_banco" ? location.reload() : repetir())}
        >
          Tentar de novo
        </Botao>
      </Aviso>
    );
  }
  if (dados === undefined) {
    return (
      <div aria-busy="true">
        <p className="sr-only" role="status">
          Carregando
        </p>
        {espera}
      </div>
    );
  }
  return children(dados);
}
