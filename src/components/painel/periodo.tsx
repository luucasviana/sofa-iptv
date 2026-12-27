"use client";

import { type FormEvent, useState } from "react";
import { Botao } from "@/components/ui/botao";
import { Campo } from "@/components/ui/campo";
import type { Periodo } from "@/lib/dados";
import { somarDias } from "@/lib/formatos";

export type Escolha = "1" | "7" | "30" | "90" | "datas";

/** Período que os números seguem. Começa nos últimos 30 dias, contando com hoje. */
export function usePeriodo(hoje: string) {
  const [escolha, setEscolha] = useState<Escolha>("30");
  const [datas, setDatas] = useState<Periodo>({ inicio: somarDias(hoje, -29), fim: hoje });
  const periodo =
    escolha === "datas" ? datas : { inicio: somarDias(hoje, 1 - Number(escolha)), fim: hoje };
  return { escolha, setEscolha, periodo, setDatas, chave: `${periodo.inicio}:${periodo.fim}` };
}

/** Escolha livre de datas. Só vale depois de Aplicar, com as duas certas. */
export function DatasDoPeriodo({
  periodo,
  hoje,
  aoAplicar,
}: {
  periodo: Periodo;
  hoje: string;
  aoAplicar: (datas: Periodo) => void;
}) {
  const [inicio, setInicio] = useState(periodo.inicio);
  const [fim, setFim] = useState(periodo.fim);
  const [erro, setErro] = useState<string>();
  function aplicar(evento: FormEvent) {
    evento.preventDefault();
    const problema =
      !inicio || !fim
        ? "Escolha as duas datas."
        : inicio > fim
          ? "A primeira data precisa vir antes da última."
          : inicio < somarDias(fim, -730)
            ? "Escolha um período de até dois anos."
            : undefined;
    setErro(problema);
    if (!problema) aoAplicar({ inicio, fim });
  }
  return (
    <form noValidate onSubmit={aplicar} className="grid max-w-xl gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <Campo
        rotulo="De"
        type="date"
        max={hoje}
        value={inicio}
        erro={erro}
        onChange={(e) => setInicio(e.target.value)}
      />
      <Campo
        rotulo="Até"
        type="date"
        max={hoje}
        value={fim}
        onChange={(e) => setFim(e.target.value)}
      />
      <Botao type="submit" className="sm:mt-7.5 sm:min-h-13 sm:self-start">
        Aplicar
      </Botao>
    </form>
  );
}
