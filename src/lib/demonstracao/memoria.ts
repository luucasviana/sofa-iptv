"use client";

// O que a demonstração guarda no navegador fora do banco: quem está dentro do painel, a TV de
// mentira e o cupom do link. Leve de propósito: a página do site usa este arquivo sem abrir o banco.
import { versao } from "@/gerado/banco/tamanho.json";
import padrao from "@/gerado/ofertas.json";

const CHAVE = "sofaiptv-demonstracao";

export type TvDoCliente = { codigo: string; chave: string };

export type Memoria = {
  /** Muda a cada "Recomeçar": o banco seguinte tem outro nome e começa do zero. */
  rodada: number;
  usuario: string | null;
  tv: TvDoCliente | null;
  cupom: { cupom: string; parceiro: string } | null;
  /** Chave que cifra a lista, gerada neste navegador. */
  chaveDasListas: string | null;
  /** Cópia da última resposta de ofertas(), para a página do site acompanhar os preços do painel. */
  ofertas: typeof padrao;
};

const inicial = (rodada = 0): Memoria => ({
  rodada,
  usuario: null,
  tv: null,
  cupom: null,
  chaveDasListas: null,
  ofertas: padrao,
});

export const MEMORIA_INICIAL = inicial();

let texto: string | null = null;
let atual = MEMORIA_INICIAL;

/** Sempre o mesmo objeto enquanto nada muda, como o useSyncExternalStore pede. */
export function lerMemoria(): Memoria {
  const guardado = localStorage.getItem(CHAVE);
  if (guardado !== texto) {
    texto = guardado;
    try {
      const dados = JSON.parse(guardado ?? "{}");
      // Demonstração de uma versão anterior do banco: só a rodada continua valendo.
      atual =
        dados.versao === versao ? { ...inicial(), ...dados } : inicial((dados.rodada ?? -1) + 1);
    } catch {
      atual = inicial();
    }
  }
  return atual;
}

const ouvintes = new Set<() => void>();

export function guardar(parte: Partial<Memoria>) {
  localStorage.setItem(CHAVE, JSON.stringify({ versao, ...lerMemoria(), ...parte }));
  for (const avisar of ouvintes) avisar();
}

export function ouvirMemoria(avisar: () => void) {
  ouvintes.add(avisar);
  addEventListener("storage", avisar);
  return () => {
    ouvintes.delete(avisar);
    removeEventListener("storage", avisar);
  };
}

const PREFIXO = "sofaiptv-";
export const nomeDoBanco = () => `${PREFIXO}${versao}-${lerMemoria().rodada}`;

/** Apaga tudo o que a visita fez. As outras abas abertas percebem pela memória e recarregam. */
export async function recomecar() {
  localStorage.setItem(CHAVE, JSON.stringify({ versao, ...inicial(lerMemoria().rodada + 1) }));
  await apagarBancosAntigos();
}

/** Só pede: banco ainda aberto em outra aba some quando ela fechar. */
export async function apagarBancosAntigos() {
  const bancos = (await indexedDB.databases?.()) ?? [];
  for (const { name } of bancos) {
    if (name?.includes(PREFIXO) && !name.endsWith(nomeDoBanco())) indexedDB.deleteDatabase(name);
  }
}
