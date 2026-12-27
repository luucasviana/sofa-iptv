"use client";

import { ComTv } from "@/components/cliente/com-tv";
import { Moldura } from "@/components/cliente/moldura";
import { PaginaDoPix } from "@/components/cliente/pix";

export default function Pix() {
  return (
    <Moldura volta={{ href: "/assinar", titulo: "Voltar para os planos" }}>
      <ComTv>{(tv) => <PaginaDoPix tv={tv} />}</ComTv>
    </Moldura>
  );
}
