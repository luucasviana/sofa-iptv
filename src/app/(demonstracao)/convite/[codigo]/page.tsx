import type { Metadata } from "next";
import { PaginaDoConvite } from "@/components/entrada/convite";

export const metadata: Metadata = {
  title: "Convite de parceiro",
  robots: { index: false },
};

export default async function Convite({ params }: { params: Promise<{ codigo: string }> }) {
  return <PaginaDoConvite codigo={(await params).codigo} />;
}
