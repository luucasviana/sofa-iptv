"use client";

import { ComTv } from "@/components/cliente/com-tv";
import { ListaEnviada } from "@/components/cliente/lista";
import { Moldura } from "@/components/cliente/moldura";

export default function Enviada() {
  return (
    <Moldura>
      <ComTv>{(tv) => <ListaEnviada tv={tv} />}</ComTv>
    </Moldura>
  );
}
