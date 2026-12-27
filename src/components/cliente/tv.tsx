"use client";

import { Tv as IconeTv } from "lucide-react";
import type { ReactNode } from "react";
import { Selo } from "@/components/ui/selo";
import { abrir_app, type Tv } from "@/lib/dados";
import { guardar } from "@/lib/demonstracao/memoria";

const sortear = (quantos: number, ate: number) =>
  Array.from(crypto.getRandomValues(new Uint32Array(quantos)), (n) => n % ate);

let ligando: Promise<Tv> | null = null;

/** Liga uma TV de mentira: sorteia código e chave, como o app faria, e se apresenta ao banco. */
export function ligarTv() {
  ligando ??= (async () => {
    const tv = {
      codigo: sortear(6, 256)
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join(":")
        .toUpperCase(),
      chave: sortear(6, 10).join(""),
    };
    await abrir_app(tv);
    guardar({ tv });
    return tv;
  })().finally(() => {
    ligando = null;
  });
  return ligando;
}

/** Cartão com a TV que está sendo cuidada. */
export function CartaoDaTv({
  rotulo,
  tv,
  encontrada,
  children,
}: {
  rotulo: string;
  tv: Tv;
  encontrada?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3.5 rounded-cartao border border-borda bg-superficie p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-cartao bg-borda-suave">
          <IconeTv aria-hidden="true" className="size-5.5 text-principal" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="text-mini text-apoio">{rotulo}</p>
            {encontrada && <Selo tom="certo">Encontrada</Selo>}
          </div>
          <p className="font-mono text-base font-semibold text-forte">{tv.codigo}</p>
          {encontrada && <p className="text-mini text-apoio">Chave {tv.chave}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}
