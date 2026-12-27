import type { Metadata } from "next";
import { Suspense } from "react";
import { EsperaDoPainel } from "@/components/painel/moldura";
import { Parceiros } from "@/components/painel/parceiros";

export const metadata: Metadata = { title: "Parceiros" };

export default function Pagina() {
  return (
    <Suspense fallback={<EsperaDoPainel />}>
      <Parceiros />
    </Suspense>
  );
}
