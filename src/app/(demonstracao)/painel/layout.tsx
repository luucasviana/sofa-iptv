import type { Metadata } from "next";
import type { ReactNode } from "react";
import { MolduraDoPainel } from "@/components/painel/moldura";

export const metadata: Metadata = {
  title: { default: "Painel do dono", template: "%s · Painel do dono" },
};

export default function Painel({ children }: { children: ReactNode }) {
  return <MolduraDoPainel>{children}</MolduraDoPainel>;
}
