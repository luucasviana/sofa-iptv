"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { Recusado } from "@/components/demonstracao/carregado";
import { Botao } from "@/components/ui/botao";
import { entrar_na_demonstracao } from "@/lib/dados";
import { useAcao } from "@/lib/dados/use-dados";

/** Botão que troca de papel na demonstração e abre o painel daquela pessoa. */
export function EntrarComo({
  quem,
  destino = quem === "dono" ? "/painel" : "/parceiro",
  ...resto
}: Omit<ComponentProps<typeof Botao>, "onClick" | "disabled"> & {
  quem: Parameters<typeof entrar_na_demonstracao>[0];
  destino?: string;
}) {
  const router = useRouter();
  const [{ fazendo, erro }, entrar] = useAcao(async () => {
    await entrar_na_demonstracao(quem);
    router.push(destino);
  });
  return (
    <>
      <Recusado erro={erro} />
      <Botao disabled={fazendo} onClick={() => entrar()} {...resto} />
    </>
  );
}
