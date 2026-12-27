import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Pagamento" };

export default function Parte({ children }: { children: ReactNode }) {
  return children;
}
