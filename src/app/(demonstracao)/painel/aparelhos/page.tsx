import type { Metadata } from "next";
import { Suspense } from "react";
import { Aparelhos } from "@/components/painel/aparelhos";
import { EsperaDoPainel } from "@/components/painel/moldura";

export const metadata: Metadata = { title: "Aparelhos" };

export default function Pagina() {
  return (
    <Suspense fallback={<EsperaDoPainel />}>
      <Aparelhos />
    </Suspense>
  );
}
