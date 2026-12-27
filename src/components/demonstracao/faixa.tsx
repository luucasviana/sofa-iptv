"use client";

import { FlaskConical, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Botao } from "@/components/ui/botao";
import { Dialogo } from "@/components/ui/dialogo";
import { useAcao } from "@/lib/dados/use-dados";
import { type EstadoDoBanco, fecharBanco, lerEstado, ouvirEstado } from "@/lib/demonstracao/banco";
import { recomecar } from "@/lib/demonstracao/memoria";
import { useMemoria, useNoNavegador } from "@/lib/demonstracao/use-memoria";

const FECHADO: EstadoDoBanco = { fase: "fechado" };

/** Outra aba recomeçou: o banco desta não vale mais, então a página abre de novo. */
function useRecarregarSeRecomecou() {
  const { rodada } = useMemoria();
  const noNavegador = useNoNavegador();
  const primeira = useRef<number>(undefined);
  useEffect(() => {
    if (!noNavegador) return;
    primeira.current ??= rodada;
    if (primeira.current !== rodada) location.reload();
  }, [rodada, noNavegador]);
}

/** Aviso fixo no topo de toda página que faz de conta: nada é cobrado e nada sai do navegador. */
export function Faixa() {
  const banco = useSyncExternalStore(ouvirEstado, lerEstado, () => FECHADO);
  const [perguntando, setPerguntando] = useState(false);
  const [{ fazendo }, apagar] = useAcao(async () => {
    fecharBanco();
    await recomecar();
    location.assign("/#demonstracao");
  });
  useRecarregarSeRecomecou();

  return (
    <aside
      aria-label="Aviso de demonstração"
      className="relative border-b border-borda-suave bg-rebaixado text-mini text-apoio"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <p className="flex min-w-0 items-start gap-2 py-2">
          <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-principal" />
          <span>
            <strong className="font-semibold text-forte">Demonstração.</strong> Nada é cobrado. Os
            dados são inventados e ficam só neste navegador.
          </span>
        </p>
        <div className="-mr-3 flex shrink-0 items-center">
          <Link
            href="/"
            className="flex min-h-11 items-center px-3 text-texto underline-offset-4 hover:text-forte hover:underline max-md:sr-only max-md:focus:not-sr-only"
          >
            Sobre o projeto
          </Link>
          <Botao
            variante="discreto"
            aria-label="Recomeçar a demonstração"
            onClick={() => setPerguntando(true)}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            <span className="max-md:hidden">Recomeçar a demonstração</span>
          </Botao>
        </div>
      </div>
      {banco.fase === "abrindo" && (
        <div role="status" className="border-t border-borda-suave">
          <p className="mx-auto max-w-7xl px-4 py-1.5 sm:px-6">
            {banco.porcento < 100
              ? `Baixando o banco da demonstração: ${banco.porcento}%`
              : "Preparando os dados de exemplo"}
          </p>
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-0.5 bg-principal transition-[width] duration-300"
            style={{ width: `${banco.porcento}%` }}
          />
        </div>
      )}
      <Dialogo
        aberto={perguntando}
        titulo="Recomeçar a demonstração?"
        aoFechar={() => setPerguntando(false)}
        acoes={
          <>
            <Botao onClick={() => setPerguntando(false)}>Agora não</Botao>
            <Botao variante="principal" disabled={fazendo} onClick={apagar}>
              Apagar e recomeçar
            </Botao>
          </>
        }
      >
        <p className="text-corpo">
          O que você fez até aqui é apagado deste navegador: pedidos, cadastros e saques. A
          demonstração volta aos dados de exemplo.
        </p>
      </Dialogo>
    </aside>
  );
}
