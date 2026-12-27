import type { Metadata } from "next";
import { Mostruario } from "@/components/vitrine/mostruario";
import { Rodape } from "@/components/vitrine/rodape";
import { Topo } from "@/components/vitrine/topo";

export const metadata: Metadata = {
  title: "Componentes",
  description: "Os componentes de interface do SofáIPTV, com os tokens do guia de design.",
};

export default function PaginaComponentes() {
  return (
    <>
      <Topo />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-titulo font-bold tracking-tight">Componentes</h1>
        <p className="mt-2 max-w-[65ch] text-apoio">
          As peças que montam esta vitrine e que vão montar o site e os painéis. Os valores vêm do
          guia de design.
        </p>
        <Mostruario />
      </main>
      <Rodape />
    </>
  );
}
