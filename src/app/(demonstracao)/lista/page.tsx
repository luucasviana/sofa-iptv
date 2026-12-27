import type { Metadata } from "next";
import { PedirCodigo } from "@/components/cliente/lista";
import { Moldura } from "@/components/cliente/moldura";

export const metadata: Metadata = { title: "Digite o código da TV" };

export default function Lista() {
  return (
    <Moldura>
      <PedirCodigo />
    </Moldura>
  );
}
