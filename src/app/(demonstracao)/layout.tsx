import type { ReactNode } from "react";
import { Faixa } from "@/components/demonstracao/faixa";

export default function Demonstracao({ children }: { children: ReactNode }) {
  return (
    <>
      <Faixa />
      {children}
    </>
  );
}
