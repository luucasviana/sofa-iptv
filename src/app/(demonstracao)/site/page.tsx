import type { Metadata } from "next";
import { PaginaDoSite } from "@/components/site/pagina";

export const metadata: Metadata = {
  title: "Site",
  description:
    "Player de IPTV em português para Roku, Android TV, Google TV e TV Box. Cadastre a lista pelo celular e assista na TV.",
};

export default function Site() {
  return <PaginaDoSite />;
}
