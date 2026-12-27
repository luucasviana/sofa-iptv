"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Recusa } from "@/lib/dados/recusas";
import { ouvirMudancas } from "@/lib/demonstracao/banco";

export type Consulta<R> = {
  /** Fica com a resposta anterior enquanto a próxima não chega. */
  dados: R | undefined;
  erro: Recusa | null;
  carregando: boolean;
  repetir: () => void;
};

function comoRecusa(erro: unknown) {
  if (erro instanceof Recusa) return erro;
  // Não é recusa do banco, é defeito: fica no console para quem for corrigir.
  console.error(erro);
  return new Recusa("");
}

/**
 * Busca de novo quando a chave muda e quando qualquer dado muda, nesta aba ou em outra.
 * Chave vazia espera: serve para quando ainda falta saber algo.
 */
export function useDados<R>(chave: string | null, buscar: () => Promise<R>): Consulta<R> {
  const [resposta, setResposta] = useState<{ chave: string; dados?: R; erro: Recusa | null }>();
  const vez = useRef(0);

  const carregar = useEffectEvent(async () => {
    if (chave === null) return;
    vez.current += 1;
    const minha = vez.current;
    try {
      const dados = await buscar();
      if (minha === vez.current) setResposta({ chave, dados, erro: null });
    } catch (erro) {
      if (minha === vez.current) setResposta({ chave, erro: comoRecusa(erro) });
    }
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave diz quando buscar de novo
  useEffect(() => {
    carregar();
  }, [chave]);
  useEffect(() => ouvirMudancas(() => carregar()), []);

  const [, repetir] = useAcao(async () => carregar());
  return {
    dados: resposta?.dados,
    erro: resposta?.chave === chave ? resposta.erro : null,
    carregando: resposta?.chave !== chave,
    repetir,
  };
}

/**
 * Botão que grava: enquanto a primeira vez não termina, os outros cliques não fazem nada.
 * Devolve o que a tela precisa mostrar: se está esperando e a recusa, se houve.
 */
export function useAcao<A extends unknown[]>(
  fazer: (...valores: A) => Promise<unknown>,
): [{ fazendo: boolean; erro: Recusa | null; limpar: () => void }, (...valores: A) => void] {
  const ocupado = useRef(false);
  const [fazendo, setFazendo] = useState(false);
  const [erro, setErro] = useState<Recusa | null>(null);

  async function tentar(...valores: A) {
    if (ocupado.current) return;
    ocupado.current = true;
    setFazendo(true);
    setErro(null);
    try {
      await fazer(...valores);
    } catch (recusa) {
      setErro(comoRecusa(recusa));
    } finally {
      ocupado.current = false;
      setFazendo(false);
    }
  }
  return [{ fazendo, erro, limpar: () => setErro(null) }, tentar];
}
