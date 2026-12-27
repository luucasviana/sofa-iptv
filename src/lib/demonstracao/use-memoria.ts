"use client";

import { useSyncExternalStore } from "react";
import { lerMemoria, MEMORIA_INICIAL, ouvirMemoria } from "@/lib/demonstracao/memoria";

/** O que a demonstração lembra neste navegador. No primeiro desenho da página, ainda vazio. */
export const useMemoria = () =>
  useSyncExternalStore(ouvirMemoria, lerMemoria, () => MEMORIA_INICIAL);

const nada = () => () => {};

/** Falso só no HTML que vem pronto do servidor, quando ainda não dá para ler a memória. */
export const useNoNavegador = () =>
  useSyncExternalStore(
    nada,
    () => true,
    () => false,
  );
