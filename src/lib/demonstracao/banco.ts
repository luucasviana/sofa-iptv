"use client";

// Porta de entrada do banco da demonstração. Só src/lib/dados usa este arquivo.
import versoes from "@/gerado/banco/tamanho.json";
import { apagarBancosAntigos, nomeDoBanco } from "@/lib/demonstracao/memoria";
import type { Andamento, Comando, ErroDoBanco, Recado } from "@/lib/demonstracao/mensagens";

export type EstadoDoBanco =
  | { fase: "fechado" }
  | { fase: "abrindo"; porcento: number }
  | { fase: "aberto" }
  | { fase: "falhou"; mensagem: string };

export class FalhaDoBanco extends Error {
  codigo: string;
  regra?: string;
  constructor({ codigo, mensagem, regra }: ErroDoBanco) {
    super(mensagem);
    this.codigo = codigo;
    this.regra = regra;
  }
}

type Espera = {
  comando: Comando;
  certo: (linhas: unknown[]) => void;
  errado: (erro: Error) => void;
};

const esperando = new Map<string, Espera>();
const ouvintesDoEstado = new Set<() => void>();
const ouvintesDeMudanca = new Set<() => void>();

let estado: EstadoDoBanco = { fase: "fechado" };
let canal: BroadcastChannel | null = null;
let trabalhador: Worker | null = null;

function mudarEstado(novo: EstadoDoBanco) {
  estado = novo;
  for (const avisar of ouvintesDoEstado) avisar();
}

export const lerEstado = () => estado;

export function ouvirEstado(avisar: () => void) {
  ouvintesDoEstado.add(avisar);
  return () => {
    ouvintesDoEstado.delete(avisar);
  };
}

/** Avisa quando algum dado muda, nesta aba ou em outra. */
export function ouvirMudancas(avisar: () => void) {
  ouvintesDeMudanca.add(avisar);
  return () => {
    ouvintesDeMudanca.delete(avisar);
  };
}

export function avisarMudanca() {
  enviar({ tipo: "mudou" });
  for (const avisar of ouvintesDeMudanca) avisar();
}

const enviar = (recado: Recado) => canal?.postMessage(recado);

function receber({ data }: MessageEvent<Recado>) {
  if (data.tipo === "pronto") {
    if (estado.fase !== "aberto") apagarBancosAntigos();
    mudarEstado({ fase: "aberto" });
    // Banco novo no ar, ou assumido por outra aba: refaz o que ficou sem resposta.
    for (const [id, { comando }] of esperando) enviar({ tipo: "pedido", id, comando });
  } else if (data.tipo === "mudou") {
    for (const avisar of ouvintesDeMudanca) avisar();
  } else if (data.tipo === "resposta" || data.tipo === "erro") {
    const espera = esperando.get(data.id);
    if (!espera) return;
    esperando.delete(data.id);
    if (data.tipo === "resposta") espera.certo(data.linhas);
    else espera.errado(new FalhaDoBanco(data.erro));
  }
}

/** Solta o banco desta aba, para outra assumir ou para ele poder ser apagado. */
export function fecharBanco() {
  trabalhador?.terminate();
  trabalhador = null;
  canal?.close();
  canal = null;
}

function falhar(mensagem: string) {
  mudarEstado({ fase: "falhou", mensagem });
  for (const { errado } of esperando.values()) {
    errado(new FalhaDoBanco({ codigo: "sem_banco", mensagem }));
  }
  esperando.clear();
  fecharBanco();
}

/** Começa a abrir o banco, se ainda não começou. Pode ser chamada à toa. */
export function abrirBanco() {
  if (canal) return;
  const nome = nomeDoBanco();
  canal = new BroadcastChannel(`banco:${nome}`);
  canal.onmessage = receber;
  mudarEstado({ fase: "abrindo", porcento: 0 });
  // Se outra aba já está com o banco, ela responde na hora e esta não baixa nada.
  enviar({ tipo: "alguem" });
  trabalhador = new Worker(new URL("./trabalhador.ts", import.meta.url), {
    type: "module",
    name: nome,
  });
  trabalhador.onmessage = ({ data }: MessageEvent<Andamento>) => {
    if (data.fase === "falhou") falhar(data.mensagem);
    if (estado.fase !== "abrindo") return;
    if (data.fase === "preparando") mudarEstado({ fase: "abrindo", porcento: 100 });
    if (data.fase === "baixando") {
      const porcento = Math.min(99, Math.floor((data.bytes / versoes.bytes) * 100));
      if (porcento !== estado.porcento) mudarEstado({ fase: "abrindo", porcento });
    }
  };
  trabalhador.onerror = () => falhar("O banco da demonstração não abriu.");
}

export function executar<T>(comando: Comando): Promise<T[]> {
  abrirBanco();
  return new Promise((certo, errado) => {
    const id = crypto.randomUUID();
    esperando.set(id, { comando, certo: certo as Espera["certo"], errado });
    if (estado.fase === "aberto") enviar({ tipo: "pedido", id, comando });
  });
}
