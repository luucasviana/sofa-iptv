import Link from "next/link";
import type { ComponentProps } from "react";
import { classes } from "@/lib/classes";

export type VarianteBotao = "principal" | "secundario" | "realce" | "discreto";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-botao font-semibold whitespace-nowrap transition-[translate,box-shadow,background-color,color] duration-150 ease-saida disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-40";

const DEGRAU = "active:translate-y-[3px] active:shadow-none";

const VARIANTES: Record<VarianteBotao, string> = {
  principal: `bg-principal text-tinta shadow-degrau-principal hover:brightness-105 ${DEGRAU}`,
  secundario: `border border-borda bg-superficie text-forte shadow-degrau hover:bg-borda-suave ${DEGRAU}`,
  realce: `border border-principal/60 bg-principal-fundo text-forte shadow-degrau hover:brightness-110 ${DEGRAU}`,
  discreto: "text-texto hover:bg-borda-suave hover:text-forte",
};

type Aparencia = {
  variante?: VarianteBotao;
  /** Botão quadrado, só com ícone. Pede aria-label. */
  soIcone?: boolean;
  /** Ação que fecha um formulário ou abre a página: mais alta e com letra maior. */
  grande?: boolean;
};

function aparencia({ variante = "secundario", soIcone, grande }: Aparencia, className?: string) {
  return classes(
    BASE,
    VARIANTES[variante],
    grande ? "min-h-14 px-6 text-base" : soIcone ? "w-11" : "px-4.5 text-corpo",
    className,
  );
}

/** Botão de ação. Um "principal" por tela. */
export function Botao({
  variante,
  soIcone,
  grande,
  className,
  type = "button",
  ...resto
}: ComponentProps<"button"> & Aparencia) {
  return (
    <button
      type={type}
      className={aparencia({ variante, soIcone, grande }, className)}
      {...resto}
    />
  );
}

/** O mesmo botão quando ele leva a outra página. */
export function BotaoLink({
  variante,
  soIcone,
  grande,
  className,
  ...resto
}: ComponentProps<typeof Link> & Aparencia) {
  return <Link className={aparencia({ variante, soIcone, grande }, className)} {...resto} />;
}
