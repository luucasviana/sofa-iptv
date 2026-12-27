import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Lista enviada" };

export default function Parte({ children }: { children: ReactNode }) {
  return children;
}
