import type { Metadata } from "next";
import { Suspense } from "react";
import { EsperaDoPainel } from "@/components/painel/moldura";
import { NovoParceiro } from "@/components/painel/novo-parceiro";

export const metadata: Metadata = { title: "Novo parceiro" };

export default function Pagina() {
  return (
    <Suspense fallback={<EsperaDoPainel />}>
      <NovoParceiro />
    </Suspense>
  );
}
