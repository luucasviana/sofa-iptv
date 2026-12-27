"use client";

import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Botao } from "@/components/ui/botao";
import { classes } from "@/lib/classes";

const FORMAS = {
  centro:
    "m-auto max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] rounded-cartao border border-borda",
  lado: "ml-auto h-dvh max-h-none w-[min(28rem,100vw)] max-w-none border-l border-borda",
};

/** Janela sobre a página. `forma="lado"` vira painel lateral (tela cheia no celular). */
export function Dialogo({
  aberto,
  aoFechar,
  titulo,
  forma = "centro",
  children,
  acoes,
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  forma?: keyof typeof FORMAS;
  children: ReactNode;
  acoes?: ReactNode;
}) {
  const caixa = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    if (aberto) caixa.current?.showModal();
    else caixa.current?.close();
  }, [aberto]);

  return (
    // O teclado já fecha com Esc: o <dialog> nativo dispara onClose.
    // biome-ignore lint/a11y/useKeyWithClickEvents: o clique aqui é só o atalho de tocar fora
    <dialog
      ref={caixa}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={(evento) => evento.target === caixa.current && aoFechar()}
      className={classes("bg-superficie text-texto backdrop:bg-veu", FORMAS[forma])}
    >
      {aberto && (
        <div className="flex h-full flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id={idTitulo} className="text-secao font-semibold">
              {titulo}
            </h2>
            <Botao variante="discreto" soIcone aria-label="Fechar" onClick={aoFechar}>
              <X aria-hidden="true" className="size-5" />
            </Botao>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {acoes && <div className="flex flex-wrap justify-end gap-3 pb-1">{acoes}</div>}
        </div>
      )}
    </dialog>
  );
}
