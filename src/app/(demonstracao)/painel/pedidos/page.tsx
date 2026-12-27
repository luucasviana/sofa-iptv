import type { Metadata } from "next";
import { Suspense } from "react";
import { EsperaDoPainel } from "@/components/painel/moldura";
import { Pedidos } from "@/components/painel/pedidos";

export const metadata: Metadata = { title: "Pedidos" };

export default function Pagina() {
  return (
    <Suspense fallback={<EsperaDoPainel />}>
      <Pedidos />
    </Suspense>
  );
}
