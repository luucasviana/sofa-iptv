"use client";

import { Checkout } from "@/components/cliente/checkout";
import { ComTv } from "@/components/cliente/com-tv";
import { Moldura } from "@/components/cliente/moldura";

export default function Assinar() {
  return (
    <Moldura seguro larga>
      <ComTv>{(tv) => <Checkout tv={tv} />}</ComTv>
    </Moldura>
  );
}
