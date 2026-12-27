import type { Metadata } from "next";
import { QueroSerParceiro } from "@/components/site/quero-ser-parceiro";
import { TopoComVolta } from "@/components/site/topo";

export const metadata: Metadata = {
  title: "Quero ser parceiro",
  description: "Indique o SofáIPTV com o seu cupom e ganhe comissão em cada venda.",
};

export default function PaginaQueroSerParceiro() {
  return (
    <>
      <TopoComVolta />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-14">
        <QueroSerParceiro />
      </main>
    </>
  );
}
