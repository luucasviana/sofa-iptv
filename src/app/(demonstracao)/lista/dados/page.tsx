"use client";

import { ComTv } from "@/components/cliente/com-tv";
import { DadosDaLista } from "@/components/cliente/lista";
import { Moldura } from "@/components/cliente/moldura";

export default function Dados() {
  return (
    <Moldura>
      <ComTv>{(tv) => <DadosDaLista tv={tv} />}</ComTv>
    </Moldura>
  );
}
