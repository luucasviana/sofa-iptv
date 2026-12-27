import { ChevronLeft, Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BotaoLink } from "@/components/ui/botao";
import { Marca } from "@/components/ui/marca";
import { classes } from "@/lib/classes";

/** Página que o cliente abre no celular: uma coluna, com a marca ou a volta no alto. */
export function Moldura({
  volta,
  seguro,
  larga,
  children,
}: {
  volta?: { href: string; titulo: string };
  seguro?: boolean;
  larga?: boolean;
  children: ReactNode;
}) {
  const largura = larga ? "max-w-md lg:max-w-5xl" : "max-w-md";
  return (
    <>
      <header
        className={classes(
          "mx-auto flex min-h-20 items-center justify-between gap-3 px-4 sm:px-6",
          largura,
        )}
      >
        {volta ? (
          <>
            <BotaoLink soIcone href={volta.href} aria-label={volta.titulo}>
              <ChevronLeft aria-hidden="true" className="size-5" />
            </BotaoLink>
            <p className="flex-1 font-semibold text-forte">Pagamento</p>
          </>
        ) : (
          <Link href="/site" aria-label="SofáIPTV, início" className="flex min-h-11 items-center">
            <Marca />
          </Link>
        )}
        {seguro && (
          <p className="flex items-center gap-1.5 text-mini text-apoio">
            <Lock aria-hidden="true" className="size-3.5" />
            Pagamento de demonstração
          </p>
        )}
      </header>
      <main className={classes("mx-auto px-4 pb-14 sm:px-6", largura)}>{children}</main>
    </>
  );
}

export function Titulo({ children, texto }: { children: ReactNode; texto: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-titulo font-bold tracking-tight">{children}</h1>
      <p className="text-pretty text-apoio">{texto}</p>
    </div>
  );
}
