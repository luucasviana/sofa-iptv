import dados from "@/gerado/telas.json";

export type Aparelho = "tv" | "computador" | "celular";

export type Variacao = { id: string; nome: string; padrao: string; opcoes: string[] };

/** Imagem do TMDB dentro da miniatura. Posição e tamanho em porcentagem. */
export type CapaDaMiniatura = { src: string; x: number; y: number; l: number; a: number };

export type Tela = {
  slug: string;
  titulo: string;
  largura: number;
  altura: number;
  aparelho: Aparelho;
  /** Slug da mesma tela no outro tamanho (computador ou celular), quando existe. */
  par: string | null;
  interativa: boolean;
  variacoes: Variacao[];
  /** Vazio quando a tela não tem capa ou foi gerada sem a chave do TMDB. */
  capas: CapaDaMiniatura[];
};

export type Secao = { id: string; titulo: string; descricao: string; telas: Tela[] };

export type Grupo = { id: string; nome: string; resumo: string; secoes: Secao[] };

/** Fonte única das telas. O arquivo sai de scripts/gerar-telas.mjs. */
export const grupos = dados as Grupo[];

/** Todas as telas, na ordem em que a vitrine mostra. */
export const telas = grupos.flatMap((grupo) => grupo.secoes.flatMap((secao) => secao.telas));

export const contarTelas = (grupo: Grupo) =>
  grupo.secoes.reduce((total, secao) => total + secao.telas.length, 0);

export function acharTela(slug: string) {
  const indice = telas.findIndex((tela) => tela.slug === slug);
  const tela = telas[indice];
  if (!tela) return null;
  const grupo = grupos.find((g) => g.secoes.some((s) => s.telas.includes(tela)));
  return {
    tela,
    indice,
    grupo: grupo?.nome ?? "",
    anterior: telas[indice - 1] ?? null,
    proxima: telas[indice + 1] ?? null,
  };
}
