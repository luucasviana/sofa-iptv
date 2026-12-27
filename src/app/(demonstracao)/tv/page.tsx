import type { Metadata } from "next";
import { TelaDaTv } from "@/components/cliente/tela-da-tv";

export const metadata: Metadata = { title: "A TV do cliente" };

export default function Tv() {
  return <TelaDaTv />;
}
