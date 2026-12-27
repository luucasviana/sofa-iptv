import Link from "next/link";
import { BotaoLink } from "@/components/ui/botao";
import { Marca } from "@/components/ui/marca";

export function Topo() {
  return (
    <header className="border-b border-borda-suave">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="SofáIPTV, início" className="flex min-h-11 items-center">
          <Marca />
        </Link>
        <nav aria-label="Principal" className="-mr-4 flex">
          <BotaoLink variante="discreto" href="/#demonstracao" className="max-sm:hidden">
            Demonstração
          </BotaoLink>
          <BotaoLink variante="discreto" href="/#telas">
            Telas
          </BotaoLink>
          <BotaoLink variante="discreto" href="/#guia" className="max-sm:hidden">
            Guia de design
          </BotaoLink>
          <BotaoLink variante="discreto" href="/componentes" className="max-sm:hidden">
            Componentes
          </BotaoLink>
        </nav>
      </div>
    </header>
  );
}
