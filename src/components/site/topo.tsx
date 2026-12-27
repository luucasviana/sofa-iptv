import { ChevronLeft, MonitorDown } from "lucide-react";
import Link from "next/link";
import { BotaoLink } from "@/components/ui/botao";
import { Marca } from "@/components/ui/marca";

const LINKS = [
  { href: "#como-funciona", titulo: "Como funciona" },
  { href: "#planos", titulo: "Planos" },
  { href: "#duvidas", titulo: "Dúvidas" },
  { href: "/site/parceiro", titulo: "Seja parceiro" },
  { href: "#ja-tenho", titulo: "Já tenho o app" },
];

export function TopoDoSite() {
  return (
    <header className="border-b border-borda-suave">
      <div className="mx-auto flex min-h-19 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <Link href="/site" aria-label="SofáIPTV, início" className="flex min-h-11 items-center">
          <Marca />
        </Link>
        <nav aria-label="Principal" className="flex max-lg:hidden">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-11 items-center px-4 text-corpo text-texto hover:text-forte"
            >
              {link.titulo}
            </Link>
          ))}
        </nav>
        <BotaoLink variante="principal" href="/tv">
          <MonitorDown aria-hidden="true" className="size-4.5" />
          <span className="sm:hidden">Instalar</span>
          <span className="max-sm:hidden">Testar 7 dias grátis</span>
        </BotaoLink>
      </div>
    </header>
  );
}

/** Topo das páginas curtas: a marca e a volta. */
export function TopoComVolta() {
  return (
    <header className="border-b border-borda-suave">
      <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/site" aria-label="SofáIPTV, início" className="flex min-h-11 items-center">
          <Marca />
        </Link>
        <Link
          href="/site"
          className="flex min-h-11 items-center gap-1.5 text-corpo text-texto hover:text-forte"
        >
          <ChevronLeft aria-hidden="true" className="size-4.5" />
          Voltar para o site
        </Link>
      </div>
    </header>
  );
}
