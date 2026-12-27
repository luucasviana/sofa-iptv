export type Papel = "anon" | "authenticated" | "service_role" | "migrador";

/** Um comando SQL feito com o papel certo, como a API do Supabase faria. */
export type Comando = { papel: Papel; usuario?: string | null; sql: string; valores?: unknown[] };

export type ErroDoBanco = { codigo: string; mensagem: string; regra?: string };

/** Entre as abas e o trabalhador que está com o banco aberto. */
export type Recado =
  | { tipo: "pedido"; id: string; comando: Comando }
  | { tipo: "resposta"; id: string; linhas: unknown[] }
  | { tipo: "erro"; id: string; erro: ErroDoBanco }
  | { tipo: "pronto" }
  | { tipo: "alguem" }
  | { tipo: "mudou" };

/** O que o trabalhador conta para a própria aba enquanto abre o banco. */
export type Andamento =
  | { fase: "baixando"; bytes: number }
  | { fase: "preparando" }
  | { fase: "falhou"; mensagem: string };
